<?php

namespace App\Services\Assistant;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

/** Talks to the Worker that runs the models. */
class AssistantGateway
{
    public function __construct(private AssistantKeys $keys) {}

    public static function enabled(): bool
    {
        return (string) config('assistant.url') !== '';
    }

    /** @param array<array{role: string, content: string}> $messages */
    public function write(array $messages): string
    {
        return $this->post('/write', ['messages' => $messages]);
    }

    public function listen(string $audio): string
    {
        return $this->post('/listen', ['audio' => base64_encode($audio)]);
    }

    private function post(string $path, array $data): string
    {
        $body = json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE | JSON_THROW_ON_ERROR);
        try {
            $response = Http::withHeaders($this->keys->headers($path, $body))->withBody($body)->acceptJson()
                ->connectTimeout(8)->timeout(50)->post(rtrim((string) config('assistant.url'), '/').$path);
        } catch (ConnectionException $e) {
            Log::warning('Assistant: '.$e->getMessage());
            throw new AssistantUnavailable('unavailable');
        }
        if ($response->failed() || ! is_string($response->json('text'))) {
            Log::warning('Assistant: '.$response->status().' '.mb_substr((string) $response->json('error'), 0, 100));
            throw new AssistantUnavailable($response->json('error') === 'allowance' ? 'allowance' : 'unavailable');
        }

        return $response->json('text');
    }
}
