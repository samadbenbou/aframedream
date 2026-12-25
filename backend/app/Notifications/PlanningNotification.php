<?php

namespace App\Notifications;

use App\Models\CalendarEvent;
use App\Models\Task;
use App\Notifications\Channels\SafeBroadcastChannel;
use App\Services\Realtime;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Carbon;

/** Something happened to an event or a task that concerns the reader. $key is an entry of afd.planning. */
class PlanningNotification extends Notification
{
    public function __construct(public string $key, public CalendarEvent|Task $subject) {}

    public function via(object $notifiable): array
    {
        return Realtime::enabled() ? ['database', SafeBroadcastChannel::class] : ['database'];
    }

    public function toArray(object $notifiable): array
    {
        $l = $notifiable->locale ?: 'fr';
        $isEvent = $this->subject instanceof CalendarEvent;
        $url = $isEvent ? '/admin/calendar' : '/admin/tasks';

        return [
            'kind' => $isEvent ? 'event' : 'task',
            'title' => __('afd.planning.'.$this->key, ['title' => $this->subject->title], $l),
            'body' => $isEvent ? $this->eventBody($l) : $this->taskBody($l),
            'url' => in_array($this->key, ['event_cancelled', 'visitor_cancelled'], true) ? $url : $url.'?open='.$this->subject->id,
        ];
    }

    public function toBroadcast(object $notifiable): BroadcastMessage
    {
        return new BroadcastMessage($this->toArray($notifiable));
    }

    private function eventBody(string $l): string
    {
        $event = $this->subject;
        $when = $event->all_day
            ? $this->day($event->starts_at, $l).', '.__('afd.planning.all_day', [], $l)
            : $this->day($event->starts_at->copy()->setTimezone(config('site.timezone')), $l, 'HH:mm');

        return $when.($event->location ? ' · '.$event->location : '');
    }

    private function taskBody(string $l): ?string
    {
        return $this->subject->due_date ? __('afd.planning.due', ['date' => $this->day($this->subject->due_date, $l)], $l) : null;
    }

    private function day(Carbon $date, string $l, string $time = ''): string
    {
        return $date->copy()->locale($l)->isoFormat(trim('dddd D MMMM '.$time));
    }
}
