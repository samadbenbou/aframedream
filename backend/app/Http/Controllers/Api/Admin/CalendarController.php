<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Planning\CalendarEventRequest;
use App\Http\Resources\Planning\CalendarEventResource;
use App\Http\Resources\Planning\CrmLinks;
use App\Http\Resources\Planning\TaskResource;
use App\Models\Appointment;
use App\Models\CalendarEvent;
use App\Models\Invoice;
use App\Models\Lead;
use App\Models\LeaveRequest;
use App\Models\SupplierInvoice;
use App\Models\Task;
use App\Models\User;
use App\Services\AppointmentMailer;
use App\Services\PlanningNotifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Symfony\Component\HttpFoundation\Response;

class CalendarController extends Controller
{
    private const WITH = ['participants', 'creator', ...CrmLinks::RELATIONS];

    private const MAX_DAYS = 100;

    public function __construct(private PlanningNotifier $notifier, private AppointmentMailer $mailer) {}

    /** Everything to show between two dates: events, tasks to finish, and dates that come from other parts of the dashboard. */
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate([
            'from' => ['required', 'date_format:Y-m-d'],
            'to' => ['required', 'date_format:Y-m-d', 'after_or_equal:from'],
            'mine' => ['sometimes', 'boolean'],
        ]);
        $user = $request->user();
        $mine = $request->boolean('mine');
        [$from, $to] = [$data['from'], $data['to']];
        abort_if(Carbon::parse($from)->diffInDays($to) > self::MAX_DAYS, 422);
        // Timed records are in UTC and the reader's day is not: take one day more on each side, the screen sorts them by day.
        $start = Carbon::parse($from)->subDay();
        $end = Carbon::parse($to)->addDays(2);

        $events = CalendarEvent::query()->visibleTo($user)->with(self::WITH)
            ->when($mine, fn ($q) => $q->concerning($user))
            ->where('starts_at', '<', $end)->where('ends_at', '>=', $start)->orderBy('starts_at')->limit(1000)->get();
        $tasks = Task::query()->visibleTo($user)->with(['assignee', 'creator', ...CrmLinks::RELATIONS])
            ->when($mine, fn ($q) => $q->where('assigned_to', $user->id))
            ->whereBetween('due_date', [$from, $to])->orderBy('due_date')->limit(1000)->get();

        return response()->json(['data' => [
            'events' => CalendarEventResource::collection($events)->resolve(),
            'tasks' => TaskResource::collection($tasks)->resolve(),
            'dates' => $mine ? [] : $this->otherDates($user, $from, $to, $start, $end),
        ]]);
    }

    public function show(Request $request, CalendarEvent $calendarEvent): CalendarEventResource
    {
        abort_unless($calendarEvent->canBeSeenBy($request->user()), 404);

        return new CalendarEventResource($calendarEvent->load(self::WITH));
    }

    public function store(CalendarEventRequest $request): JsonResponse
    {
        $user = $request->user();
        $event = DB::transaction(function () use ($request, $user) {
            $event = CalendarEvent::create($request->attributesToSave() + ['created_by' => $user->id]);
            $event->participants()->sync($request->participantIds() ?? [$user->id]);

            return $event;
        });
        $this->notifier->event($event, 'event_invited', $event->participants()->pluck('users.id')->all(), $user);

        return (new CalendarEventResource($event->load(self::WITH)))->response()->setStatusCode(201);
    }

    public function update(CalendarEventRequest $request, CalendarEvent $calendarEvent): CalendarEventResource
    {
        $user = $request->user();
        abort_unless($calendarEvent->canBeSeenBy($user), 404);
        abort_unless($calendarEvent->canBeEditedBy($user), 403);

        $before = $calendarEvent->participants()->pluck('users.id')->all();
        [$moved, $retimed] = DB::transaction(function () use ($request, $calendarEvent) {
            $calendarEvent->fill($request->attributesToSave())->save();
            $moved = $calendarEvent->wasChanged(['starts_at', 'ends_at', 'all_day', 'location']);
            $retimed = $calendarEvent->wasChanged(['starts_at', 'ends_at']);
            if (($ids = $request->participantIds()) !== null) {
                $calendarEvent->participants()->sync($ids);
            }
            if ($calendarEvent->wasChanged('remind_at')) {
                DB::table('calendar_event_user')->where('calendar_event_id', $calendarEvent->id)->update(['reminded_at' => null]);
            }

            return [$moved, $retimed];
        });
        $after = $calendarEvent->participants()->pluck('users.id')->all();
        $this->notifier->event($calendarEvent, 'event_invited', array_diff($after, $before), $user);
        if ($moved) {
            $this->notifier->event($calendarEvent, 'event_moved', array_intersect($after, $before), $user);
        }

        if ($retimed) {
            $this->tellVisitor($calendarEvent, 'moved');
        }

        return new CalendarEventResource($calendarEvent->fresh(self::WITH));
    }

    public function destroy(Request $request, CalendarEvent $calendarEvent): Response
    {
        $user = $request->user();
        abort_unless($calendarEvent->canBeSeenBy($user), 404);
        abort_unless($calendarEvent->canBeEditedBy($user), 403);
        $calendarEvent->delete();
        if ($calendarEvent->ends_at->isFuture()) {
            $this->notifier->event($calendarEvent, 'event_cancelled', $calendarEvent->participants()->pluck('users.id')->all(), $user);
            $this->tellVisitor($calendarEvent, 'cancelled');
        }

        return response()->noContent();
    }

    /** A visitor who booked on the website gets an e-mail when the team moves or cancels the meeting. */
    private function tellVisitor(CalendarEvent $event, string $key): void
    {
        $appointment = Appointment::query()->with('host')->where('calendar_event_id', $event->id)->where('starts_at', '>', now())
            ->where(fn ($q) => $key === 'cancelled' ? $q->where('cancelled_by', 'staff') : $q->where('status', 'booked'))->first();
        if ($appointment) {
            $this->mailer->visitor($appointment, $key);
        }
    }

    /** Read-only entries: meetings asked for by leads, client invoices to collect and supplier invoices to pay. */
    private function otherDates(User $user, string $from, string $to, Carbon $start, Carbon $end): array
    {
        $dates = [];
        if ($user->hasAbility('crm.view')) {
            Lead::query()->where('preferred_meeting_at', '>=', $start)->where('preferred_meeting_at', '<', $end)->limit(300)->get()
                ->each(function (Lead $x) use (&$dates) {
                    $dates[] = ['kind' => 'lead_meeting', 'id' => $x->id, 'at' => $x->preferred_meeting_at->toIso8601String(), 'title' => $x->full_name, 'url' => '/admin/leads/'.$x->id];
                });
        }
        if ($user->hasAbility('invoices.view')) {
            Invoice::query()->with('client')->whereIn('status', ['issued', 'partially_paid', 'overdue'])->whereBetween('due_date', [$from, $to])->limit(300)->get()
                ->each(function (Invoice $x) use (&$dates) {
                    $dates[] = ['kind' => 'invoice_due', 'id' => $x->id, 'at' => $x->due_date->toDateString(), 'title' => trim($x->number.' · '.$x->client?->display_name, ' ·'), 'url' => '/admin/invoices/'.$x->id];
                });
        }
        if ($user->hasAbility('purchases.view')) {
            SupplierInvoice::query()->open()->with('supplier')->whereBetween('due_date', [$from, $to])->limit(300)->get()
                ->each(function (SupplierInvoice $x) use (&$dates) {
                    $dates[] = ['kind' => 'supplier_due', 'id' => $x->id, 'at' => $x->due_date->toDateString(), 'title' => $x->supplier_number.' · '.$x->supplier?->name, 'url' => '/admin/supplier-invoices?open='.$x->id];
                });
        }
        if ($user->hasAbility('team.view')) {
            LeaveRequest::query()->with('member')->where('status', 'approved')->overlapping($from, $to)->limit(300)->get()
                ->each(function (LeaveRequest $x) use (&$dates) {
                    $dates[] = ['kind' => 'leave', 'id' => $x->id, 'at' => $x->starts_on->toDateString(), 'until' => $x->ends_on->toDateString(), 'title' => $x->member?->full_name ?? '—', 'url' => '/admin/leave'];
                });
        }

        return $dates;
    }
}
