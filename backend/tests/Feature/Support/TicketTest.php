<?php

namespace Tests\Feature\Support;

use App\Models\Ticket;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class TicketTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    private const PUBLIC = '/api/v1/support/tickets';

    private const ADMIN = '/api/v1/admin/tickets';

    private function payload(array $overrides = []): array
    {
        return $overrides + ['full_name' => 'Amine Client', 'email' => 'Amine@Example.com', 'category' => 'defect', 'subject' => 'Leak in the roof',
            'message' => 'Water comes in near the window.', 'consent' => true, 'privacy_version' => '2026-12'];
    }

    public function test_a_client_and_staff_exchange_on_a_ticket(): void
    {
        $agent = $this->staff('sales', ['locale' => 'en']);
        $client = $this->client(['email' => 'amine@example.com']);
        $token = $this->postJson(self::PUBLIC.'?locale=en', $this->payload())->assertCreated()->json('data.token');
        $ticket = Ticket::firstOrFail();
        $this->assertSame([$client->id, 'en', 'website'], [$ticket->client_id, $ticket->locale, $ticket->source]);
        $this->assertSame('New support ticket from Amine Client', $agent->notifications()->first()->data['title']);

        $this->actingAs($agent);
        $url = self::ADMIN.'/'.$ticket->id;
        $this->getJson('/api/v1/admin/badges')->assertOk()->assertJsonPath('data.tickets', 1);
        $this->postJson("$url/messages", ['body' => 'Check the warranty first', 'is_internal' => true])->assertCreated()->assertJsonPath('data.status', 'open');
        $this->postJson("$url/messages", ['body' => 'We come on Monday.'])->assertCreated()->assertJsonPath('data.status', 'waiting')
            ->assertJsonPath('data.assigned_to.id', $agent->id)->assertJsonCount(3, 'data.messages');

        $page = $this->getJson(self::PUBLIC."/$token")->assertOk()->assertJsonCount(2, 'data.messages')->assertJsonMissing(['Check the warranty first']);
        $this->assertSame(['reference', 'subject', 'category', 'status', 'created_at', 'messages'], array_keys($page->json('data')));

        $this->putJson($url, ['status' => 'resolved'])->assertOk();
        $this->postJson(self::PUBLIC."/$token/messages", ['body' => 'It still leaks'])->assertCreated()->assertJsonPath('data.status', 'open');
        $this->assertNull($ticket->fresh()->resolved_at);
        $this->assertSame(2, $agent->notifications()->count());
    }

    public function test_bad_requests_and_unknown_tokens(): void
    {
        $this->postJson(self::PUBLIC, $this->payload(['consent' => false, 'message' => 'short']))->assertUnprocessable()->assertJsonValidationErrors(['consent', 'message']);
        $this->postJson(self::PUBLIC, $this->payload(['message' => '<b><i></i></b>']))->assertUnprocessable()->assertJsonValidationErrors('message');
        $this->postJson(self::PUBLIC, $this->payload(['website' => 'spam']))->assertCreated()->assertJsonPath('data.token', null);
        $this->assertSame(0, Ticket::count());
        $this->getJson(self::PUBLIC.'/'.str_repeat('a', 48))->assertNotFound();
        $this->getJson(self::PUBLIC.'/1')->assertNotFound();
    }

    public function test_staff_open_filter_and_delete_tickets(): void
    {
        $this->signIn('manager');
        $agent = $this->staff('sales');
        $id = $this->postJson(self::ADMIN, ['subject' => 'Phone call', 'name' => 'Sara', 'priority' => 'urgent', 'assigned_to' => $agent->id, 'message' => 'Asked about the pool'])
            ->assertCreated()->assertJsonPath('data.messages.0.is_internal', true)->json('data.id');
        $this->assertSame(1, $agent->notifications()->count());
        $this->getJson(self::ADMIN.'?status=active&search=sara')->assertOk()->assertJsonPath('meta.total', 1)->assertJsonMissingPath('data.0.public_path');
        $this->getJson('/api/v1/admin/search?q=Phone')->assertJsonPath('data.tickets.0.id', $id);
        $token = Ticket::find($id)->token;
        $this->deleteJson(self::ADMIN."/$id")->assertNoContent();
        $this->getJson(self::PUBLIC."/$token")->assertNotFound();
    }

    public function test_the_address_of_a_ticket_stays_out_of_search_engines(): void
    {
        $token = str_repeat('a', 48);
        $this->get("/fr/support/$token")->assertOk()->assertSee('noindex', false)->assertDontSee($token);
        $this->get('/sitemap.xml')->assertOk()->assertSee('/en/support', false);
    }
}
