<?php

namespace App\Services;

use Illuminate\Support\Facades\Log;
use Throwable;

/**
 * Broadcast an event without ever breaking the HTTP request when the WebSocket server (Reverb) is
 * unreachable or not configured. Clients fall back to polling in that case.
 */
final class Realtime
{
    public static function enabled(): bool
    {
        $driver = config('broadcasting.default');

        return ! in_array($driver, [null, 'null', 'log'], true)
            && ! empty(config("broadcasting.connections.$driver.key"));
    }

    public static function dispatch(object $event): void
    {
        try {
            event($event);
        } catch (Throwable $e) {
            Log::warning('Realtime broadcast failed: '.$e->getMessage(), ['event' => $event::class]);
        }
    }
}
