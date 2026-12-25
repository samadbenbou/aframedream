<?php

namespace Tests\Feature\Planning;

use App\Models\Invoice;
use App\Models\Setting;
use App\Models\Task;
use App\Services\Assistant\AssistantKeys;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Factory;
use Illuminate\Http\Client\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Http;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class AssistantTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    private const URL = '/api/v1/admin/assistant';

    protected function setUp(): void
    {
        parent::setUp();
        config(['assistant.url' => 'https://assistant.test/']);
        Http::preventStrayRequests();
    }

    private function modelSays(mixed $answer): void
    {
        Http::fake(['assistant.test/*' => Http::response(['text' => is_string($answer) ? $answer : json_encode($answer)])]);
    }

    private function ask(string $text = 'Hello')
    {
        return $this->postJson(self::URL, ['messages' => [['role' => 'user', 'content' => $text]]]);
    }

    private function instructions(): string
    {
        return Http::recorded()->last()[0]->data()['messages'][0]['content'];
    }

    public function test_requests_are_signed_with_a_key_that_the_site_publishes(): void
    {
        $this->signIn('sales');
        $this->modelSays(['reply' => 'Salam!', 'action' => null]);
        $this->ask()->assertOk()->assertExactJson(['data' => ['reply' => 'Salam!', 'action' => null]]);

        $key = base64_decode($this->getJson('/api/v1/assistant/key')->assertOk()->json('data.public_key'));
        Http::assertSent(fn (Request $r) => $r->url() === 'https://assistant.test/write' && sodium_crypto_sign_verify_detached(
            base64_decode($r->header('X-Signature')[0]), $r->header('X-Time')[0].'./write.'.hash('sha256', $r->body()), $key
        ));

        $stored = Setting::query()->where('key', AssistantKeys::SETTING)->sole();
        $this->assertFalse($stored->is_public);
        $this->assertSame(SODIUM_CRYPTO_SIGN_PUBLICKEYBYTES, strlen($key));
        $this->assertStringNotContainsString($stored->value['private'], $this->getJson('/api/v1/assistant/key')->content());
    }

    public function test_proposals_are_cleaned_and_nothing_is_saved(): void
    {
        $this->signIn('sales');
        $this->modelSays(['reply' => 'Wajed.', 'action' => ['type' => 'event', 'title' => ' Karim ', 'starts_at' => '2026-12-28T10:00', 'minutes' => 90, 'kind' => 'party', 'location' => 'Essaouira', 'created_by' => 1]]);
        $this->travelTo('2026-12-25 03:00:00');
        $this->ask()->assertOk()->assertJsonPath('data.action', [
            'type' => 'event', 'title' => 'Karim', 'starts_at' => '2026-12-28T10:00:00+00:00', 'ends_at' => '2026-12-28T11:30:00+00:00', 'kind' => 'meeting', 'location' => 'Essaouira',
        ]);
        $this->assertDatabaseCount('calendar_events', 0);
    }

    public function test_what_the_model_writes_is_not_trusted(): void
    {
        $this->signIn('sales');
        foreach ([
            ['type' => 'open', 'url' => 'https://evil.test'], ['type' => 'open', 'url' => '/admin/users'], ['type' => 'delete', 'id' => 1], ['type' => 'event', 'title' => 'x', 'starts_at' => '2026-02-31T10:00'],
            ['type' => 'event', 'title' => 'x'], ['type' => 'quote', 'items' => ['x', ['description' => '']]], 'text', ['type' => ['x']],
        ] as $action) {
            Http::swap(new Factory);
            $this->modelSays(['reply' => ['no'], 'action' => $action]);
            $this->ask()->assertOk()->assertExactJson(['data' => ['reply' => '', 'action' => null]]);
        }
        Http::swap(new Factory);
        $this->modelSays('{"reply": "cut of');
        $this->ask()->assertOk()->assertJsonPath('data.reply', '');
    }

    public function test_the_assistant_knows_no_more_than_the_person_who_asks(): void
    {
        $client = $this->client(['name' => 'Karim Secret', 'email' => 'karim@example.test']);
        Invoice::create(['issue_date' => '2025-12-01', 'subtotal' => 1200, 'client_id' => $client->id, 'number' => 'FAC-9', 'status' => 'issued', 'total' => 1200, 'amount_paid' => 200, 'currency' => 'MAD', 'due_date' => '2026-01-01']);
        $this->modelSays(['reply' => 'ok', 'action' => ['type' => 'quote', 'items' => [['description' => 'Cabin']]]]);

        $editor = $this->signIn('editor');
        Task::create(['title' => 'Write the article', 'assigned_to' => $editor->id, 'created_by' => $editor->id]);
        Task::create(['title' => 'Task of someone else', 'created_by' => $this->staff()->id]);
        $this->ask()->assertOk()->assertJsonPath('data.action', null);
        $this->assertStringContainsString('Write the article', $this->instructions());
        foreach (['Task of someone else', 'Karim Secret', 'FAC-9', '/admin/invoices', '"type":"quote"'] as $hidden) {
            $this->assertStringNotContainsString($hidden, $this->instructions());
        }

        $this->signIn('manager');
        $this->ask()->assertOk()->assertJsonPath('data.action.items.0', ['description' => 'Cabin', 'details' => null, 'quantity' => 1, 'unit' => 'u', 'unit_price' => 0]);
        $this->assertStringContainsString('Karim Secret', $this->instructions());
        $this->assertStringContainsString('1000.00 MAD', $this->instructions());
        $this->assertStringNotContainsString('karim@example.test', $this->instructions());
    }

    public function test_lines_of_a_document(): void
    {
        $this->modelSays(['reply' => '', 'action' => ['type' => 'quote', 'items' => [
            ['description' => 'Cabane en bois 8x8 m', 'quantity' => 64, 'unit' => 'm2', 'unit_price' => 3500.456], ['description' => 'Piscine', 'quantity' => -2, 'unit' => 'pool', 'unit_price' => 'cheap'],
        ]]]);
        $this->signIn('editor');
        $this->postJson(self::URL.'/lines', ['description' => 'cabane', 'locale' => 'fr'])->assertForbidden();
        $this->signIn('accountant');
        $this->postJson(self::URL.'/lines', ['description' => 'cabane', 'locale' => 'fr'])->assertOk()->assertExactJson(['data' => ['items' => [
            ['description' => 'Cabane en bois 8x8 m', 'details' => null, 'quantity' => 64, 'unit' => 'm2', 'unit_price' => 3500.46],
            ['description' => 'Piscine', 'details' => null, 'quantity' => 1, 'unit' => 'u', 'unit_price' => 0],
        ]]]);
    }

    public function test_voice(): void
    {
        $this->signIn('sales');
        $this->modelSays(' بغيت موعد مع كريم ');
        $wav = 'RIFF'.pack('V', 36 + 3200).'WAVEfmt '.pack('VvvVVvv', 16, 1, 1, 16000, 32000, 2, 16).'data'.pack('V', 3200).str_repeat("\0\0", 1600);
        $this->post(self::URL.'/transcribe', ['audio' => UploadedFile::fake()->createWithContent('voice.wav', $wav)], ['Accept' => 'application/json'])->assertOk()->assertJsonPath('data.text', 'بغيت موعد مع كريم');
        Http::assertSent(fn (Request $r) => base64_decode($r->data()['audio']) === $wav);
        $this->post(self::URL.'/transcribe', ['audio' => UploadedFile::fake()->createWithContent('voice.wav', '<html></html>')], ['Accept' => 'application/json'])->assertStatus(422);
    }

    public function test_failures_and_limits_are_explained(): void
    {
        $this->ask()->assertUnauthorized();
        $this->signIn('sales');
        Http::fake(['assistant.test/*' => Http::sequence()->push(['error' => 'allowance'], 429)->push('', 500)->whenEmpty(Http::response(['text' => '{"reply":"ok"}']))]);
        $this->ask()->assertStatus(503)->assertJsonPath('message', __('afd.assistant.allowance', [], 'en'));
        $this->ask()->assertStatus(503)->assertJsonPath('message', __('afd.assistant.unavailable', [], 'en'));
        for ($i = 0; $i < 8; $i++) {
            $this->ask()->assertOk();
        }
        $this->ask()->assertStatus(429)->assertJsonPath('message', __('afd.assistant.limit', [], 'en'));
        config(['assistant.url' => '']);
        $this->travel(2)->minutes();
        $this->ask()->assertNotFound();
        $this->getJson('/api/v1/admin/meta')->assertJsonPath('data.assistant', false);
    }
}
