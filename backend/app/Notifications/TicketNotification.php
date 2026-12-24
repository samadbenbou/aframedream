<?php

namespace App\Notifications;

use App\Models\Ticket;
use App\Notifications\Channels\SafeBroadcastChannel;
use App\Services\Realtime;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Illuminate\Notifications\Notification;

/** $key is an entry of afd.support. */
class TicketNotification extends Notification
{
    public function __construct(public string $key, public Ticket $ticket) {}

    public function via(object $notifiable): array
    {
        return Realtime::enabled() ? ['database', SafeBroadcastChannel::class] : ['database'];
    }

    public function toArray(object $notifiable): array
    {
        return [
            'kind' => 'ticket',
            'title' => __('afd.support.'.$this->key, ['name' => $this->ticket->name], $notifiable->locale ?: 'fr'),
            'body' => $this->ticket->reference.' · '.$this->ticket->subject,
            'url' => '/admin/tickets/'.$this->ticket->id,
        ];
    }

    public function toBroadcast(object $notifiable): BroadcastMessage
    {
        return new BroadcastMessage($this->toArray($notifiable));
    }
}
