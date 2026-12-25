<?php

namespace App\Services;

use App\Models\CalendarEvent;
use App\Models\Task;
use App\Models\User;
use App\Notifications\PlanningNotification;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

/** Tells staff about the events and tasks that concern them. Nobody is told about their own action. */
class PlanningNotifier
{
    /** @param array<int> $userIds */
    public function event(CalendarEvent $event, string $key, array $userIds, User $actor): void
    {
        User::query()->whereKey(array_diff($userIds, [$actor->id]))->where('is_active', true)->get()
            ->each(fn (User $u) => $u->notify(new PlanningNotification($key, $event)));
    }

    public function task(Task $task, string $key, ?User $to, User $actor): void
    {
        if ($to && $to->is_active && $to->id !== $actor->id) {
            $to->notify(new PlanningNotification($key, $task));
        }
    }

    /**
     * Send this person the event reminders that are due. Called each time the dashboard asks for notifications,
     * because the hosting plan runs scheduled tasks only once a day. Events that are already over are skipped.
     */
    public function remind(User $user): void
    {
        $due = CalendarEvent::query()->where('remind_at', '<=', now())
            ->where(fn ($w) => $w->where('ends_at', '>=', now())
                ->orWhere(fn ($d) => $d->where('all_day', true)->where('ends_at', '>=', Task::today())))
            ->whereHas('participants', fn ($p) => $p->whereKey($user->id)->whereNull('calendar_event_user.reminded_at'))
            ->orderBy('starts_at')->limit(20)->get();
        foreach ($due as $event) {
            // Two open tabs can ask at the same moment: only the one that sets the date sends the reminder.
            $claimed = DB::table('calendar_event_user')->where('calendar_event_id', $event->id)->where('user_id', $user->id)
                ->whereNull('reminded_at')->update(['reminded_at' => now()]);
            if ($claimed) {
                $user->notify(new PlanningNotification('event_reminder', $event));
            }
        }
    }

    /**
     * The same for everybody else, for the phones of people whose dashboard is closed.
     * Called by the traffic of the site and the dashboard, at most once a minute.
     */
    public function remindEveryone(): void
    {
        if (! Cache::add('planning.reminders', 1, 60)) {
            return;
        }
        User::query()->where('is_active', true)->whereHas('pushSubscriptions')
            ->whereIn('id', DB::table('calendar_event_user')->whereNull('reminded_at')
                ->whereIn('calendar_event_id', CalendarEvent::query()->whereBetween('remind_at', [now()->subDay(), now()])->select('id'))->select('user_id'))
            ->limit(50)->get()->each(fn (User $u) => $this->remind($u));
    }

    /** Tell people, once per task, that it has to be finished today. Returns the number of tasks announced. */
    public function dueToday(): int
    {
        $sent = 0;
        $tasks = Task::query()->with(['assignee', 'creator'])->whereIn('status', Task::OPEN_STATUSES)
            ->where('due_date', Task::today())->whereNull('due_notified_at')->get();
        foreach ($tasks as $task) {
            if (! Task::query()->whereKey($task->id)->whereNull('due_notified_at')->update(['due_notified_at' => now()])) {
                continue;
            }
            $to = $task->assignee ?? $task->creator;
            if ($to?->is_active) {
                $to->notify(new PlanningNotification('task_due', $task));
                $sent++;
            }
        }

        return $sent;
    }
}
