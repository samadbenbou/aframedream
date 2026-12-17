<?php

namespace Tests\Feature\Crm;

use App\Models\Client;
use Database\Factories\LeadFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class LeadManagementTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    public function test_list_filters_and_search(): void
    {
        $this->signIn('sales');
        LeadFactory::new()->create(['full_name' => 'Amine Tazi', 'source' => 'quote_request', 'country' => 'MA']);
        LeadFactory::new()->investor()->create(['full_name' => 'Claire Martin', 'country' => 'FR']);
        LeadFactory::new()->create(['full_name' => 'Old lead', 'status' => 'lost', 'created_at' => now()->subMonths(3)]);

        $this->getJson('/api/v1/admin/leads')->assertOk()->assertJsonCount(3, 'data')->assertJsonPath('meta.total', 3);
        $this->getJson('/api/v1/admin/leads?type=investor')->assertJsonCount(1, 'data')->assertJsonPath('data.0.full_name', 'Claire Martin');
        $this->getJson('/api/v1/admin/leads?search=tazi')->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/admin/leads?status=lost')->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/admin/leads?date_from='.now()->subWeek()->toDateString())->assertJsonCount(2, 'data');
        $this->getJson('/api/v1/admin/leads?country=FR')->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/admin/leads?assigned_to=none')->assertJsonCount(3, 'data');
    }

    public function test_status_change_and_assignment_create_activities(): void
    {
        $me = $this->signIn('manager');
        $colleague = $this->staff('sales');
        $lead = LeadFactory::new()->create();

        $this->putJson("/api/v1/admin/leads/{$lead->id}", ['status' => 'contacted', 'assigned_to' => $colleague->id])
            ->assertOk()->assertJsonPath('data.status', 'contacted');

        $types = $lead->activities()->pluck('type')->all();
        $this->assertContains('status_change', $types);
        $this->assertContains('assignment', $types);
        $this->assertSame($colleague->id, $lead->fresh()->assigned_to);
        $this->assertSame($me->id, $lead->activities()->where('type', 'status_change')->first()->user_id);

        $this->postJson("/api/v1/admin/leads/{$lead->id}/activities", ['type' => 'call', 'body' => 'Appel — rappeler lundi'])->assertCreated();
        $this->assertSame(3, $lead->activities()->count());

        $this->putJson("/api/v1/admin/leads/{$lead->id}", ['source' => 'manual'])->assertStatus(422);
        $this->putJson("/api/v1/admin/leads/{$lead->id}", ['status' => 'bogus'])->assertStatus(422);
    }

    public function test_staff_can_create_and_soft_delete_a_lead(): void
    {
        $this->signIn('sales');
        $id = $this->postJson('/api/v1/admin/leads', ['full_name' => 'Walk-in visitor', 'email' => 'walkin@example.com', 'phone' => '+212611111111', 'locale' => 'fr'])
            ->assertCreated()->assertJsonPath('data.source', 'manual')->json('data.id');
        $this->deleteJson("/api/v1/admin/leads/$id")->assertNoContent();
        $this->assertSoftDeleted('leads', ['id' => $id]);
    }

    public function test_lead_conversion_creates_or_links_a_client(): void
    {
        $this->signIn('sales');
        $lead = LeadFactory::new()->create(['email' => 'new@example.com', 'full_name' => 'Nora Benali']);
        $this->postJson("/api/v1/admin/leads/{$lead->id}/convert")->assertSuccessful()->assertJsonPath('data.name', 'Nora Benali');
        $client = Client::where('email', 'new@example.com')->firstOrFail();
        $this->assertSame($client->id, $lead->fresh()->client_id);
        $this->assertSame($lead->id, $client->source_lead_id);
        $this->assertTrue($lead->activities()->where('type', 'system')->exists(), 'conversion is logged on the lead timeline');

        // An existing client with the same email is linked instead of duplicated
        $existing = $this->client(['email' => 'known@example.com']);
        $lead2 = LeadFactory::new()->create(['email' => 'KNOWN@example.com']);
        $this->postJson("/api/v1/admin/leads/{$lead2->id}/convert")->assertSuccessful()->assertJsonPath('data.id', $existing->id);
        $this->assertSame($existing->id, $lead2->fresh()->client_id);
        $this->assertSame(2, Client::count());
    }

    public function test_csv_export_is_utf8_bom_semicolon_and_honours_filters(): void
    {
        $this->signIn('sales');
        LeadFactory::new()->investor()->create(['full_name' => 'Ахмед « Ünïcødé »', 'email' => 'inv@example.com', 'message' => '=HYPERLINK("http://evil")']);
        LeadFactory::new()->create(['full_name' => 'Client only', 'email' => 'c@example.com']);

        $res = $this->get('/api/v1/admin/leads/export?type=investor&locale=fr', ['Accept' => 'text/csv'])->assertOk();
        $this->assertStringContainsString('text/csv', $res->headers->get('Content-Type'));
        $this->assertStringContainsString('attachment', $res->headers->get('Content-Disposition'));
        $csv = $res->streamedContent();
        $this->assertStringStartsWith("\xEF\xBB\xBF", $csv);
        $lines = array_values(array_filter(explode("\n", trim(substr($csv, 3)))));
        $this->assertCount(2, $lines); // header + 1 investor
        $this->assertStringContainsString(';', $lines[0]);
        $this->assertStringContainsString('Ахмед « Ünïcødé »', $lines[1]);
        $this->assertStringNotContainsString('Client only', $csv);
        $this->assertStringNotContainsString(';=HYPERLINK', $csv, 'formula injection must be neutralised');
    }

    public function test_client_crud_and_projects(): void
    {
        $this->signIn('manager');
        $clientId = $this->postJson('/api/v1/admin/clients', ['type' => 'company', 'name' => 'Omar Alaoui', 'company_name' => 'Atlas Lodges SARL', 'email' => 'omar@atlas.ma', 'country' => 'MA', 'ice' => '001234567000089'])
            ->assertCreated()->assertJsonPath('data.company_name', 'Atlas Lodges SARL')->json('data.id');
        $this->assertMatchesRegularExpression('/^CL-/', Client::find($clientId)->reference);

        $projectId = $this->postJson('/api/v1/admin/client-projects', ['client_id' => $clientId, 'name' => 'Écolodge RN8 — 6 cabanes', 'location' => 'Entre Marrakech et Essaouira (RN8)', 'status' => 'planning', 'budget' => 2400000, 'currency' => 'MAD'])
            ->assertCreated()->json('data.id');
        $this->putJson("/api/v1/admin/client-projects/$projectId", ['status' => 'completed'])->assertOk()->assertJsonPath('data.progress', 100);
        $this->getJson('/api/v1/admin/client-projects?client_id='.$clientId)->assertOk()->assertJsonCount(1, 'data');
        $this->getJson("/api/v1/admin/clients/$clientId")->assertOk()->assertJsonPath('data.email', 'omar@atlas.ma');

        $this->putJson("/api/v1/admin/clients/$clientId", ['city' => 'Essaouira'])->assertOk()->assertJsonPath('data.city', 'Essaouira');
        $this->deleteJson("/api/v1/admin/clients/$clientId")->assertNoContent();
    }
}
