<?php

namespace App\Notifications;

use App\Notifications\Channels\SafeBroadcastChannel;
use App\Services\Realtime;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Illuminate\Notifications\Notification;

/** A line in the dashboard's notifications. $key is an entry of afd.hr or afd.contracts, written in the reader's language. */
class StaffNotification extends Notification
{
    public function __construct(public string $kind, public string $key, public array $params, public string $body, public string $url) {}

    public function via(object $notifiable): array
    {
        return Realtime::enabled() ? ['database', SafeBroadcastChannel::class] : ['database'];
    }

    public function toArray(object $notifiable): array
    {
        return ['kind' => $this->kind, 'title' => __('afd.'.$this->key, $this->params, $notifiable->locale ?: 'fr'), 'body' => $this->body, 'url' => $this->url];
    }

    public function toBroadcast(object $notifiable): BroadcastMessage
    {
        return new BroadcastMessage($this->toArray($notifiable));
    }
}
