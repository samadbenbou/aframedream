<?php

namespace App\Notifications\Channels;

use Illuminate\Notifications\Channels\BroadcastChannel;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\Log;
use Throwable;

/** Broadcast channel that logs instead of failing when the WebSocket server is unavailable. */
class SafeBroadcastChannel extends BroadcastChannel
{
    public function send($notifiable, Notification $notification)
    {
        try {
            return parent::send($notifiable, $notification);
        } catch (Throwable $e) {
            Log::warning('Notification broadcast failed: '.$e->getMessage());

            return null;
        }
    }
}
