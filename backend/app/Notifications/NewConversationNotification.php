<?php

namespace App\Notifications;

use App\Models\Conversation;
use App\Models\User;
use App\Notifications\Channels\SafeBroadcastChannel;
use App\Services\Realtime;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Illuminate\Notifications\Notification;

class NewConversationNotification extends Notification
{
    use Queueable;

    public function __construct(public Conversation $conversation, public string $preview) {}

    public function via(object $notifiable): array
    {
        return Realtime::enabled() ? ['database', SafeBroadcastChannel::class] : ['database'];
    }

    public function toArray(object $notifiable): array
    {
        $l = $notifiable instanceof User ? $notifiable->locale : 'fr';
        $name = $this->conversation->visitor_name ?: __('afd.notifications.visitor', [], $l);

        return [
            'kind' => 'chat',
            'title' => __('afd.notifications.new_conversation', ['name' => $name], $l),
            'body' => mb_strimwidth($this->preview, 0, 140, '…'),
            'url' => '/admin/chat/'.$this->conversation->id,
            'conversation_id' => $this->conversation->id,
        ];
    }

    public function toBroadcast(object $notifiable): BroadcastMessage
    {
        return new BroadcastMessage($this->toArray($notifiable));
    }
}
