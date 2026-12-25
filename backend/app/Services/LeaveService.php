<?php

namespace App\Services;

use App\Models\LeaveRequest;
use App\Models\TeamMember;
use App\Models\User;
use App\Notifications\StaffNotification;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

class LeaveService
{
    public static function rules(): array
    {
        return [
            'type' => ['required', Rule::in(LeaveRequest::TYPES)],
            'starts_on' => ['required', 'date_format:Y-m-d'],
            'ends_on' => ['required', 'date_format:Y-m-d', 'after_or_equal:starts_on', 'before:'.now()->addYears(2)->toDateString()],
            'reason' => ['nullable', 'string', 'max:2000'],
        ];
    }

    public function request(TeamMember $member, array $data, User $author): LeaveRequest
    {
        $leave = DB::transaction(function () use ($member, $data, $author) {
            TeamMember::query()->whereKey($member->id)->lockForUpdate()->first(); // two requests sent together are checked one after the other
            $taken = LeaveRequest::query()->where('team_member_id', $member->id)->whereIn('status', ['pending', 'approved'])
                ->overlapping($data['starts_on'], $data['ends_on'])->exists();
            if ($taken) {
                throw ValidationException::withMessages(['starts_on' => __('afd.hr.leave_overlap', [], $author->locale ?: 'fr')]);
            }

            return LeaveRequest::create([
                'team_member_id' => $member->id, 'type' => $data['type'], 'starts_on' => $data['starts_on'], 'ends_on' => $data['ends_on'],
                'days' => $data['days'] ?? LeaveRequest::countDays($data['starts_on'], $data['ends_on']),
                'reason' => Sanitizer::text($data['reason'] ?? null, 2000, true), 'created_by' => $author->id,
            ]);
        });
        $to = StaffDirectory::withAbility('team.manage')->reject(fn (User $u) => $u->id === $author->id);
        Notification::send($to, new StaffNotification('leave', 'hr.leave_requested', ['name' => $member->full_name], $this->period($leave), '/admin/leave'));

        return $leave;
    }

    public function decide(LeaveRequest $leave, User $user, string $status, ?string $note, ?float $days): LeaveRequest
    {
        $leave->fill(['status' => $status, 'decision_note' => $note, 'decided_by' => $user->id, 'decided_at' => now()] + ($days !== null ? ['days' => $days] : []))->save();
        $person = $leave->member?->user;
        if ($person?->is_active && $person->id !== $user->id) {
            $person->notify(new StaffNotification('leave', 'hr.leave_'.$status, [], $this->period($leave), '/admin/my-space'));
        }

        return $leave;
    }

    /** Paid annual leave of one calendar year. A leave counts in the year it starts. */
    public static function balance(TeamMember $member, ?int $year = null): array
    {
        return self::balances(collect([$member]), $year)[0];
    }

    /** @param Collection<int, TeamMember> $members */
    public static function balances(Collection $members, ?int $year = null): array
    {
        $year ??= (int) now(config('site.timezone'))->format('Y');
        $sums = LeaveRequest::query()->whereIn('team_member_id', $members->pluck('id'))->where('type', 'annual')->whereIn('status', ['approved', 'pending'])
            ->whereBetween('starts_on', ["$year-01-01", "$year-12-31"])->groupBy('team_member_id', 'status')
            ->selectRaw('team_member_id, status, SUM(days) AS total')->toBase()->get()->mapWithKeys(fn ($x) => ["$x->team_member_id.$x->status" => (float) $x->total]);

        return $members->map(function (TeamMember $m) use ($sums, $year) {
            $allowance = (float) $m->leave_days_per_year;
            $taken = $sums["$m->id.approved"] ?? 0.0;

            return ['id' => $m->id, 'full_name' => $m->full_name, 'year' => $year, 'allowance' => $allowance, 'taken' => $taken, 'pending' => $sums["$m->id.pending"] ?? 0.0, 'left' => $allowance - $taken];
        })->values()->all();
    }

    public static function present(LeaveRequest $x): array
    {
        return [
            'id' => $x->id, 'type' => $x->type, 'starts_on' => $x->starts_on->toDateString(), 'ends_on' => $x->ends_on->toDateString(), 'days' => $x->days,
            'reason' => $x->reason, 'status' => $x->status, 'decision_note' => $x->decision_note, 'decided_by' => $x->decider?->name,
            'decided_at' => $x->decided_at?->toIso8601String(), 'created_at' => $x->created_at->toIso8601String(),
        ];
    }

    private function period(LeaveRequest $x): string
    {
        return $x->starts_on->format('d/m/Y').' – '.$x->ends_on->format('d/m/Y');
    }
}
