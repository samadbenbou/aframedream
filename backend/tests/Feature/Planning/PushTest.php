<?php

namespace Tests\Feature\Planning;

use App\Models\CalendarEvent;
use App\Models\PushSubscription;
use App\Models\Setting;
use App\Models\StaffThread;
use App\Models\Task;
use App\Models\User;
use App\Notifications\PlanningNotification;
use App\Services\Push\PushGateway;
use App\Services\Push\PushKeys;
use GuzzleHttp\Client;
use GuzzleHttp\Promise\Create;
use GuzzleHttp\Psr7\Response;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use RuntimeException;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class PushTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    private const URL = '/api/v1/admin/push';

    private const KEYS = ['p256dh' => 'BNcRdreALRFXTkOOUHK1EtK2wtaz5Ry4YfYCA_0QTpQtUbVlUls0VJXg7A8u-Ts1XbjhazAkj7I99e8QcYP7DkM', 'auth' => 'tBHItJI5svbpez7KI4CCXg'];

    private const PHONE = 'https://fcm.googleapis.com/fcm/send/phone';

    /** @var array<array{0: string, 1: array}> */
    private array $sent = [];

    /** @var array<string> */
    private array $gone = [];

    protected function setUp(): void
    {
        parent::setUp();
        $gateway = $this->createStub(PushGateway::class);
        $gateway->method('send')->willReturnCallback(function (array $messages) {
            foreach ($messages as [$device, $json]) {
                $this->sent[] = [$device->endpoint, json_decode($json, true)];
            }

            return $this->gone;
        });
        $this->app->instance(PushGateway::class, $gateway);
    }

    private function device(User $user, string $endpoint = self::PHONE): PushSubscription
    {
        return PushSubscription::create(['user_id' => $user->id, 'endpoint' => $endpoint, 'endpoint_hash' => PushSubscription::hash($endpoint), 'public_key' => 'k', 'auth_token' => 'a', 'device' => 'Android, Chrome']);
    }

    public function test_a_device_is_added_tested_and_removed(): void
    {
        $this->getJson(self::URL)->assertUnauthorized();
        $me = $this->signIn('editor');
        $key = $this->getJson(self::URL)->assertOk()->assertJsonPath('data.devices', [])->json('data.public_key');
        $this->assertSame(65, strlen(base64_decode(strtr($key, '-_', '+/'))));
        $this->assertSame($key, app(PushKeys::class)->pair()['publicKey']); // the same pair every time
        $this->assertStringNotContainsString(app(PushKeys::class)->pair()['privateKey'], json_encode(Setting::query()->get()));

        $body = ['endpoint' => self::PHONE, 'keys' => self::KEYS];
        $this->postJson(self::URL, ['keys' => ['p256dh' => 'BPub-key_', 'auth' => 'secret']] + $body)->assertStatus(422);
        foreach (['http://fcm.googleapis.com/x', 'https://127.0.0.1/x', 'https://evil.test/fcm.googleapis.com', 'https://evilfcm.googleapis.com.test/x', 'https://notfcm.googleapis.com/x', 'https://fcm.googleapis.com:8443/x'] as $bad) {
            $this->postJson(self::URL, ['endpoint' => $bad] + $body)->assertStatus(422);
        }
        $this->postJson(self::URL, $body, ['User-Agent' => 'Mozilla/5.0 (Linux; Android 15) Chrome/140.0 Mobile Safari/537.36'])->assertCreated()
            ->assertJsonPath('data.devices.0.device', 'Android, Chrome')->assertJsonMissing(['endpoint' => self::PHONE]);
        $this->postJson(self::URL.'/test')->assertOk()->assertJsonPath('data.sent', 1);
        $this->assertCount(1, $this->sent);

        // Someone else signs in on the same phone: it is now theirs.
        $other = $this->signIn('sales');
        $this->postJson(self::URL, $body)->assertCreated();
        $this->assertSame([$other->id], PushSubscription::query()->pluck('user_id')->all());
        $id = PushSubscription::query()->value('id');
        $this->actingAs($me)->deleteJson(self::URL.'/'.$id)->assertNotFound();
        $this->actingAs($me)->postJson(self::URL.'/forget', ['endpoint' => self::PHONE])->assertNoContent();
        $this->assertSame(1, PushSubscription::query()->count());
        $this->actingAs($other)->postJson(self::URL.'/forget', ['endpoint' => self::PHONE])->assertNoContent();
        $this->assertSame(0, PushSubscription::query()->count());
    }

    public function test_what_reaches_the_bell_also_reaches_the_phone(): void
    {
        $guest = $this->staff('sales', ['locale' => 'en']);
        $left = $this->staff('sales', ['is_active' => false]);
        $this->device($guest);
        $this->device($left, self::PHONE.'-2');
        $this->signIn('manager');
        $this->postJson('/api/v1/admin/tasks', ['title' => 'Call the farm', 'assigned_to' => $guest->id, 'priority' => 'normal', 'status' => 'todo'])->assertCreated();
        $this->assertCount(1, $this->sent);
        $this->assertStringContainsString('Call the farm', $this->sent[0][1]['title']);
        $this->assertStringStartsWith('/admin/tasks?open=', $this->sent[0][1]['url']);

        // A phone that no longer exists is forgotten.
        $this->gone = [self::PHONE];
        $this->postJson('/api/v1/admin/tasks', ['title' => 'Again', 'assigned_to' => $guest->id, 'priority' => 'normal', 'status' => 'todo'])->assertCreated();
        $this->assertSame([$left->id], PushSubscription::query()->pluck('user_id')->all());
    }

    public function test_a_colleagues_message_reaches_the_phone_of_the_members_only(): void
    {
        [$a, $b, $c] = [$this->staff('sales'), $this->staff('sales'), $this->staff('sales')];
        foreach ([$a, $b, $c] as $i => $u) {
            $this->device($u, self::PHONE.$i);
        }
        $thread = StaffThread::create(['name' => 'Essaouira', 'created_by' => $a->id]);
        $thread->members()->sync([$a->id, $b->id]);
        $this->actingAs($a)->postJson("/api/v1/admin/staff-threads/{$thread->id}/messages", ['body' => str_repeat('Bonjour ', 200)])->assertCreated();
        $this->assertSame([self::PHONE.'1'], array_column($this->sent, 0));
        $this->assertStringContainsString('Essaouira', $this->sent[0][1]['title']);
        $this->assertLessThan(300, mb_strlen($this->sent[0][1]['body']));
    }

    public function test_reminders_reach_people_whose_dashboard_is_closed(): void
    {
        $away = $this->staff('sales');
        $this->device($away);
        $event = CalendarEvent::create(['title' => 'Visit', 'type' => 'meeting', 'all_day' => false, 'starts_at' => now()->addMinutes(10), 'ends_at' => now()->addHour(), 'reminder_minutes' => 15, 'remind_at' => now()->subMinutes(5), 'created_by' => $away->id]);
        $event->participants()->sync([$away->id]);
        $this->getJson('/api/v1/site?locale=fr')->assertOk();
        $this->assertCount(1, $this->sent);
        $this->travel(2)->minutes();
        $this->getJson('/api/v1/site?locale=fr')->assertOk();
        $this->assertCount(1, $this->sent);
    }

    public function test_messages_are_encrypted_and_dead_devices_are_reported(): void
    {
        $user = $this->staff('sales');
        $devices = collect(['a', 'b', 'c'])->map(fn ($x) => tap($this->device($user, 'https://fcm.googleapis.com/fcm/send/'.$x))->update(['public_key' => self::KEYS['p256dh'], 'auth_token' => self::KEYS['auth']]));
        $seen = [];
        $http = new Client(['http_errors' => false, 'handler' => function ($request) use (&$seen) {
            $seen[] = $request;

            return Create::promiseFor(new Response(['a' => 201, 'b' => 410, 'c' => 500][substr($request->getUri()->getPath(), -1)]));
        }]);
        $gone = (new PushGateway(app(PushKeys::class), $http))->send($devices->map(fn ($d) => [$d, '{"title":"Secret visit"}'])->all());
        $this->assertSame(['https://fcm.googleapis.com/fcm/send/b'], $gone);
        $this->assertCount(3, $seen);
        $this->assertStringStartsWith('vapid t=', $seen[0]->getHeaderLine('Authorization'));
        $this->assertStringNotContainsString('Secret visit', (string) $seen[0]->getBody());
    }

    public function test_nothing_is_announced_for_a_change_that_is_undone(): void
    {
        $user = $this->staff('sales');
        $this->device($user);
        $task = Task::create(['title' => 'X', 'status' => 'todo', 'priority' => 'normal', 'created_by' => $user->id, 'assigned_to' => $user->id]);
        try {
            DB::transaction(function () use ($user, $task) {
                $user->notify(new PlanningNotification('task_due', $task));
                throw new RuntimeException;
            });
        } catch (RuntimeException) {
        }
        $this->getJson('/api/v1/site?locale=fr')->assertOk();
        $this->assertSame([], $this->sent);
    }
}
