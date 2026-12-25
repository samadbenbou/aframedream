<?php

namespace App\Services\Push;

use App\Models\PushSubscription;
use GuzzleHttp\Client;
use GuzzleHttp\ClientInterface;
use Http\Adapter\Guzzle7\Client as Adapter;
use Minishlink\WebPush\ContentEncoding;
use Minishlink\WebPush\Encryption;
use Minishlink\WebPush\MessageSentReport;
use Minishlink\WebPush\Subscription;
use Minishlink\WebPush\WebPush;
use Psr\Log\NullLogger;
use Throwable;

/** Hands encrypted messages to the push services of Google, Apple, Mozilla and Microsoft. */
class PushGateway
{
    public function __construct(private PushKeys $keys, private ?ClientInterface $http = null) {}

    /**
     * @param  array<array{0: PushSubscription, 1: string}>  $messages  device and JSON text
     * @return array<string> endpoints that no longer exist
     */
    public function send(array $messages): array
    {
        // All devices at the same time and for a few seconds at most: someone is waiting for the page.
        $http = $this->http ?? new Client(['timeout' => 5, 'connect_timeout' => 3, 'allow_redirects' => false, 'http_errors' => false]);
        $push = new WebPush(['VAPID' => ['subject' => rtrim((string) config('site.frontend_url'), '/')] + $this->keys->pair()],
            ['TTL' => 43200, 'urgency' => 'high'], client: $http, asyncClient: new Adapter($http), logger: new NullLogger);
        $push->setReuseVAPIDHeaders(true);
        foreach ($messages as [$device, $json]) {
            $push->queueNotification(Subscription::create([
                'endpoint' => $device->endpoint, 'keys' => ['p256dh' => $device->public_key, 'auth' => $device->auth_token], 'contentEncoding' => 'aes128gcm',
            ]), $json);
        }
        $gone = [];
        $push->flushPooled(function (MessageSentReport $report) use (&$gone) {
            if ($report->isSubscriptionExpired()) {
                $gone[] = $report->getEndpoint();
            } elseif (! $report->isSuccess()) {
                logger()->warning('Push notification refused', ['host' => parse_url($report->getEndpoint(), PHP_URL_HOST), 'reason' => mb_substr($report->getReason(), 0, 300)]);
            }
        });

        return $gone;
    }

    /** Keys that cannot encrypt would stop the messages of everybody else too, so they are refused when a device is added. */
    public static function usable(string $publicKey, string $authToken): bool
    {
        try {
            Encryption::encrypt('test', $publicKey, $authToken, ContentEncoding::aes128gcm);

            return true;
        } catch (Throwable) {
            return false;
        }
    }
}
