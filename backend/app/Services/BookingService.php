<?php

namespace App\Services;

use App\Models\Appointment;
use App\Models\CalendarEvent;
use App\Models\LeaveRequest;
use App\Models\Setting;
use App\Models\User;
use App\Notifications\PlanningNotification;
use Carbon\CarbonInterface;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Online booking. A time is offered when at least one of the chosen people is free: nothing in their calendar and no approved leave.
 * Opening hours are written in the company's time zone; everything stored is UTC.
 */
class BookingService
{
    public const SETTING = 'booking.config';

    private const WEEKDAY = [['09:00', '12:00'], ['14:00', '18:00']];

    public const DEFAULTS = [
        'enabled' => false, 'duration' => 30, 'notice_hours' => 24, 'horizon_days' => 30, 'places' => ['phone', 'video'], 'video_link' => null,
        'hours' => ['1' => self::WEEKDAY, '2' => self::WEEKDAY, '3' => self::WEEKDAY, '4' => self::WEEKDAY, '5' => self::WEEKDAY, '6' => [], '7' => []], 'closed' => [], 'host_ids' => [],
    ];

    private const MAX_UPCOMING = 3;

    public function __construct(private LeadIntakeService $leads, private AppointmentMailer $mailer) {}

    public static function config(): array
    {
        return array_replace(self::DEFAULTS, (array) Setting::get(self::SETTING, []));
    }

    public static function isOpen(): bool
    {
        $c = self::config();

        return $c['enabled'] && $c['host_ids'] && $c['places'];
    }

    /** @return array<string, array<string>> day (Y-m-d) => start times, only days that still have one */
    public function days(?Appointment $moving = null): array
    {
        $days = [];
        foreach ($this->openings($this->hosts(), $moving) as $slot) {
            $days[$slot['start']->copy()->setTimezone(config('site.timezone'))->toDateString()][] = $slot['start']->toIso8601ZuluString();
        }

        return $days;
    }

    /** @return array{0: Appointment, 1: bool} the appointment, and whether the visitor got an e-mail */
    public function book(array $data, Request $request): array
    {
        [$appointment, $newLead] = DB::transaction(function () use ($data, $request) {
            $slot = $this->claim($data['starts_at']);
            $upcoming = Appointment::query()->where('email', Sanitizer::email($data['email']))->where('status', 'booked')->where('starts_at', '>', now())->count();
            if ($upcoming >= self::MAX_UPCOMING) {
                throw ValidationException::withMessages(['email' => __('afd.booking.too_many')]);
            }
            [$lead, $newLead] = $this->leads->capture($data + ['source' => 'meeting_request'], $request, notify: false);
            // Each video call has its own room, so that one visitor never walks in on another.
            $video = $data['place'] === 'video' ? (self::config()['video_link'] ?: Appointment::newRoom()) : null;
            $event = CalendarEvent::create([
                'title' => __('afd.booking.event', ['name' => $lead->full_name], $slot['host']->locale ?: 'fr'),
                'type' => ['phone' => 'call', 'site' => 'site_visit'][$data['place']] ?? 'meeting',
                'starts_at' => $slot['start'], 'ends_at' => $slot['end'], 'lead_id' => $lead->id, 'client_id' => $lead->client_id,
                'location' => $video ?? $this->location($data['place'], $slot['host']->locale ?: 'fr', $lead->phone), 'description' => $lead->message, 'reminder_minutes' => 60, 'created_by' => $slot['host']->id,
            ]);
            $event->participants()->sync([$slot['host']->id]);

            return [Appointment::create([
                'place' => $data['place'], 'topic' => $data['topic'] ?? 'project', 'video_link' => $video, 'starts_at' => $slot['start'], 'ends_at' => $slot['end'], 'full_name' => $lead->full_name, 'email' => $lead->email, 'phone' => (string) $lead->phone,
                'message' => $lead->message, 'locale' => $lead->locale, 'host_id' => $slot['host']->id, 'lead_id' => $lead->id, 'calendar_event_id' => $event->id, 'status' => 'booked',
            ]), $newLead];
        });
        $this->tell($appointment, 'booked');
        if ($newLead) {
            $this->leads->notifyStaff($appointment->lead, $appointment->host_id); // the host already knows
        }

        return [$appointment, $this->mailer->visitor($appointment, 'booked')];
    }

    /** The visitor picks another time. It may go to someone else if the first person is busy. */
    public function move(Appointment $appointment, string $startsAt): Appointment
    {
        $before = $appointment->host_id;
        $appointment = DB::transaction(function () use ($appointment, $startsAt) {
            $slot = $this->claim($startsAt, $appointment);
            $a = $this->changeable($appointment);
            $a->update(['host_id' => $slot['host']->id]);
            $a->event->update(['starts_at' => $slot['start'], 'ends_at' => $slot['end'], 'created_by' => $slot['host']->id]); // the appointment follows, see CalendarEvent
            $a->event->participants()->sync([$slot['host']->id => ['reminded_at' => null]]);

            return $a->fresh();
        });
        $this->tell($appointment, 'moved');
        $this->mailer->visitor($appointment, 'moved');
        if ($before && $before !== $appointment->host_id) {
            $this->tell($appointment, 'reassigned', User::find($before));
        }

        return $appointment;
    }

    public function cancel(Appointment $appointment): Appointment
    {
        $appointment = DB::transaction(function () use ($appointment) {
            $a = $this->changeable($appointment);
            $a->update(['status' => 'cancelled', 'cancelled_by' => 'client']);
            $a->event?->delete();

            return $a;
        });
        $this->tell($appointment, 'cancelled');
        $this->mailer->visitor($appointment, 'cancelled');

        return $appointment;
    }

    private function changeable(Appointment $appointment): Appointment
    {
        $a = Appointment::query()->lockForUpdate()->findOrFail($appointment->id);
        abort_unless($a->status === 'booked' && $a->starts_at->isFuture() && $a->event, 409, __('afd.booking.closed'));

        return $a;
    }

    /** Hold the people while we look, so that two visitors cannot take the same time. */
    private function claim(string $startsAt, ?Appointment $moving = null): array
    {
        abort_unless(self::isOpen(), 409, __('afd.booking.closed'));
        $hosts = $this->hosts(true);
        $wanted = Carbon::parse($startsAt)->utc();
        foreach ($this->openings($hosts, $moving, $wanted) as $slot) {
            if ($slot['start']->equalTo($wanted)) {
                return $slot;
            }
        }
        throw ValidationException::withMessages(['starts_at' => __('afd.booking.taken')]);
    }

    /** @return Collection<int, User> */
    private function hosts(bool $lock = false): Collection
    {
        return User::query()->whereKey(self::config()['host_ids'])->where('is_active', true)->orderBy('id')->when($lock, fn ($q) => $q->lockForUpdate())->get();
    }

    /** @return iterable<array{start: Carbon, end: Carbon, host: User}> */
    private function openings(Collection $hosts, ?Appointment $moving, ?Carbon $only = null): iterable
    {
        if ($hosts->isEmpty()) {
            return;
        }
        $c = self::config();
        $tz = config('site.timezone');
        $today = Carbon::now($tz)->startOfDay();
        $first = now()->addHours((int) $c['notice_hours']);
        [$from, $to] = $only ? [$only->copy()->setTimezone($tz)->startOfDay(), $only->copy()->setTimezone($tz)->startOfDay()] : [$today->copy(), $today->copy()->addDays((int) $c['horizon_days'])];
        if ($to->gt($today->copy()->addDays((int) $c['horizon_days']))) {
            return;
        }
        $busy = $this->busy($hosts, $from, $to, $moving, $only !== null);

        for ($day = $from; $day->lte($to); $day = $day->copy()->addDay()) {
            if (in_array($day->toDateString(), $c['closed'], true)) {
                continue;
            }
            foreach ($c['hours'][(string) $day->isoWeekday()] ?? [] as [$opens, $closes]) {
                $end = $this->at($day, $closes);
                for ($start = $this->at($day, $opens); ($stop = $start->copy()->addMinutes((int) $c['duration']))->lte($end); $start = $stop) {
                    if ($start->lt($first)) {
                        continue;
                    }
                    // Whoever has the lightest day among those free.
                    $host = $hosts->filter(fn (User $u) => ! $this->overlaps($busy[$u->id], $start, $stop))->sortBy(fn (User $u) => count(array_filter($busy[$u->id], fn ($b) => $b[0]->isSameDay($start))))->first();
                    if ($host) {
                        yield ['start' => $start->copy()->utc(), 'end' => $stop->copy()->utc(), 'host' => $host];
                    }
                }
            }
        }
    }

    private function at(Carbon $day, string $time): Carbon
    {
        return $day->copy()->setTimeFromTimeString($time);
    }

    private function overlaps(array $busy, CarbonInterface $start, CarbonInterface $end): bool
    {
        foreach ($busy as [$from, $to]) {
            if ($from->lt($end) && $to->gt($start)) {
                return true;
            }
        }

        return false;
    }

    /** @return array<int, array<array{0: Carbon, 1: Carbon}>> taken periods of each person */
    private function busy(Collection $hosts, Carbon $from, Carbon $to, ?Appointment $moving, bool $lock): array
    {
        $tz = config('site.timezone');
        $ids = $hosts->modelKeys();
        $busy = array_fill_keys($ids, []);
        // All-day events carry plain dates, so the range is one day wider on both sides.
        $events = CalendarEvent::query()->where('starts_at', '<', $to->copy()->addDays(2)->utc())->where('ends_at', '>=', $from->copy()->subDay()->utc())
            ->whereHas('participants', fn ($p) => $p->whereKey($ids))->when($moving, fn ($q) => $q->whereKeyNot($moving->calendar_event_id))
            ->when($lock, fn ($q) => $q->lockForUpdate())->with('participants:id')->get();
        foreach ($events as $e) {
            $period = $e->all_day
                ? [Carbon::parse($e->starts_at->toDateString(), $tz), Carbon::parse($e->ends_at->toDateString(), $tz)->addDay()]
                : [$e->starts_at, $e->ends_at];
            foreach (array_intersect($e->participants->modelKeys(), $ids) as $id) {
                $busy[$id][] = $period;
            }
        }
        $leave = LeaveRequest::query()->where('status', 'approved')->overlapping($from->toDateString(), $to->toDateString())
            ->whereHas('member', fn ($m) => $m->whereIn('user_id', $ids))->with('member:id,user_id')->get();
        foreach ($leave as $x) {
            $busy[$x->member->user_id][] = [Carbon::parse($x->starts_on->toDateString(), $tz), Carbon::parse($x->ends_on->toDateString(), $tz)->addDay()];
        }

        return $busy;
    }

    private function location(string $place, string $locale, ?string $phone): ?string
    {
        return match ($place) {
            'phone' => $phone,
            'office' => Setting::get('contact.address', null, $locale),
            default => null,
        };
    }

    private function tell(Appointment $a, string $key, ?User $to = null): void
    {
        $to ??= $a->host;
        if ($to?->is_active) {
            $to->notify(new PlanningNotification('visitor_'.$key, $a->event()->withTrashed()->first()));
            $this->mailer->host($a, $key, $to);
        }
    }
}
