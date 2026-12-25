<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\PushSubscription;
use App\Services\Push\PushGateway;
use App\Services\Push\PushKeys;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

/** The phones and computers on which the signed-in person receives notifications. */
class PushController extends Controller
{
    /** The server writes to the address it is given, so only the push services of browsers are accepted. */
    private const SERVICES = '/(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|notify\.windows\.com|push\.apple\.com)$/';

    public function index(Request $request, PushKeys $keys): JsonResponse
    {
        return response()->json(['data' => ['public_key' => $keys->pair()['publicKey'], 'devices' => $this->devices($request)]]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'endpoint' => ['required', 'string', 'max:2000', function (string $attribute, mixed $value, Closure $fail) {
                $url = parse_url((string) $value);
                if (($url['scheme'] ?? '') !== 'https' || isset($url['port']) || isset($url['user']) || ! preg_match(self::SERVICES, strtolower($url['host'] ?? ''))) {
                    $fail('validation.url')->translate(['attribute' => $attribute]);
                }
            }],
            'keys.p256dh' => ['required', 'string', 'max:200', 'regex:/^[\w\-+\/=]+$/'],
            'keys.auth' => ['required', 'string', 'max:100', 'regex:/^[\w\-+\/=]+$/'],
        ]);
        if (! PushGateway::usable($data['keys']['p256dh'], $data['keys']['auth'])) {
            throw ValidationException::withMessages(['keys' => __('validation.regex', ['attribute' => 'keys'])]);
        }
        // A device follows the last person who signed in on it.
        PushSubscription::updateOrCreate(['endpoint_hash' => PushSubscription::hash($data['endpoint'])], [
            'user_id' => $request->user()->id, 'endpoint' => $data['endpoint'], 'public_key' => $data['keys']['p256dh'], 'auth_token' => $data['keys']['auth'],
            'device' => self::device((string) $request->userAgent()),
        ]);

        return response()->json(['data' => ['devices' => $this->devices($request)]], 201);
    }

    /** Turn off the device that asks. */
    public function forget(Request $request): Response
    {
        $endpoint = $request->validate(['endpoint' => ['required', 'string', 'max:2000']])['endpoint'];
        $request->user()->pushSubscriptions()->where('endpoint_hash', PushSubscription::hash($endpoint))->delete();

        return response()->noContent();
    }

    public function destroy(Request $request, int $id): Response
    {
        $request->user()->pushSubscriptions()->findOrFail($id)->delete();

        return response()->noContent();
    }

    public function test(Request $request, PushGateway $gateway): JsonResponse
    {
        $devices = $request->user()->pushSubscriptions()->get();
        $l = $request->user()->locale ?: 'fr';
        $json = json_encode(['title' => 'A-FRAME DREAM', 'body' => __('afd.push.test', [], $l), 'url' => '/admin/profile', 'tag' => 'test'], JSON_UNESCAPED_UNICODE);
        $gone = $devices->isEmpty() ? [] : $gateway->send($devices->map(fn ($d) => [$d, $json])->all());
        PushSubscription::query()->whereIn('endpoint_hash', array_map(PushSubscription::hash(...), $gone))->delete();

        return response()->json(['data' => ['sent' => $devices->count() - count($gone), 'devices' => $this->devices($request)]]);
    }

    private function devices(Request $request): array
    {
        return $request->user()->pushSubscriptions()->latest('updated_at')->get()
            ->map(fn (PushSubscription $d) => ['id' => $d->id, 'device' => $d->device, 'hash' => $d->endpoint_hash, 'created_at' => $d->created_at->toIso8601String()])->all();
    }

    private static function device(string $agent): string
    {
        $find = function (array $names) use ($agent): ?string {
            foreach ($names as $pattern => $name) {
                if (preg_match('/'.$pattern.'/i', $agent)) {
                    return $name;
                }
            }

            return null;
        };
        $browser = $find(['Edg' => 'Edge', 'SamsungBrowser' => 'Samsung Internet', 'OPR' => 'Opera', 'Firefox|FxiOS' => 'Firefox', 'Chrome|CriOS' => 'Chrome', 'Safari' => 'Safari']);
        $system = $find(['iPhone' => 'iPhone', 'iPad' => 'iPad', 'Android' => 'Android', 'Windows' => 'Windows', 'Mac OS' => 'Mac', 'CrOS' => 'ChromeOS', 'Linux' => 'Linux']);

        return implode(', ', array_filter([$system, $browser])) ?: '—';
    }
}
