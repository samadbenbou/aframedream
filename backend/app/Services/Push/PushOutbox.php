<?php

namespace App\Services\Push;

use App\Models\PushSubscription;
use Illuminate\Support\Facades\DB;
use Throwable;

/**
 * Notifications to show on phones and computers, sent together once the request has done its work.
 * They leave before the answer, because the hosting may pause the server as soon as it has answered.
 */
class PushOutbox
{
    /** @var array<array{0: int, 1: array}> */
    private array $waiting = [];

    /** @param array{title: string, body?: ?string, url?: ?string, tag?: ?string} $message */
    public function add(int $userId, array $message): void
    {
        // Nothing is announced for a change that is undone.
        DB::afterCommit(function () use ($userId, $message) {
            $this->waiting[] = [$userId, $message];
        });
    }

    public function flush(): void
    {
        if (! $this->waiting) {
            return;
        }
        [$waiting, $this->waiting] = [$this->waiting, []];
        try {
            $devices = PushSubscription::query()->whereIn('user_id', array_unique(array_column($waiting, 0)))
                ->whereHas('user', fn ($q) => $q->where('is_active', true))->get()->groupBy('user_id');
            $messages = [];
            foreach ($waiting as [$userId, $message]) {
                $json = json_encode([
                    'title' => mb_strimwidth($message['title'], 0, 140, '…'), 'body' => mb_strimwidth((string) ($message['body'] ?? ''), 0, 240, '…'),
                    'url' => $message['url'] ?? '/admin', 'tag' => $message['tag'] ?? null,
                ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
                foreach ($devices[$userId] ?? [] as $device) {
                    $messages[] = [$device, $json];
                }
            }
            if ($messages && $gone = app(PushGateway::class)->send($messages)) {
                PushSubscription::query()->whereIn('endpoint_hash', array_map(PushSubscription::hash(...), $gone))->delete();
            }
        } catch (Throwable $e) {
            report($e); // a phone that cannot be reached must not break what the person was doing
        }
    }
}
