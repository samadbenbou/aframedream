<?php

namespace Tests\Feature\Crm;

use App\Models\Lead;
use App\Models\LeadActivity;
use App\Notifications\NewLeadNotification;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Support\Facades\Notification;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class PublicLeadIntakeTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seedBudgetOptions();
        Notification::fake();
    }

    public function test_a_quote_request_creates_a_sanitized_lead_and_notifies_staff(): void
    {
        config(['site.leads.notify_emails' => ['contact@aframedream.ma']]);
        $sales = $this->staff('sales');
        $optedOut = $this->staff('manager', ['notify_new_leads' => false]);
        $editor = $this->staff('editor'); // no crm.view

        $res = $this->postJson('/api/v1/leads', $this->leadPayload([
            'full_name' => '  <b>Yasmine</b> El Idrissi ',
            'message' => "Bonjour <script>alert(1)</script>\nUne cabane près de l'RN8.",
            'page_url' => 'javascript:alert(1)',
            'utm' => ['utm_source' => 'instagram', 'evil' => 'x'],
        ]), ['REMOTE_ADDR' => '203.0.113.9'])
            ->assertCreated()
            ->assertJsonStructure(['data' => ['reference', 'message']]);

        $this->assertMatchesRegularExpression('/^LD-\d{4}-\d+$/', $res->json('data.reference'));
        $this->assertStringContainsString('devis', $res->json('data.message'));

        $lead = Lead::firstOrFail();
        $this->assertSame('client', $lead->type);
        $this->assertSame('quote_request', $lead->source);
        $this->assertSame('Yasmine El Idrissi', $lead->full_name);
        $this->assertStringNotContainsString('<script>', $lead->message);
        $this->assertSame('MA', $lead->country);
        $this->assertNull($lead->page_url);
        $this->assertSame(['utm_source' => 'instagram'], $lead->utm);
        $this->assertNotNull($lead->consent_at);
        $this->assertSame('2026-12', $lead->privacy_version);
        $this->assertSame(64, strlen($lead->ip_hash));
        $this->assertNotSame(hash('sha256', '203.0.113.9'), $lead->ip_hash, 'IP hash must be salted');
        $this->assertSame(1, LeadActivity::where('lead_id', $lead->id)->where('type', 'system')->count());

        Notification::assertSentTo($sales, NewLeadNotification::class);
        Notification::assertNotSentTo($optedOut, NewLeadNotification::class);
        Notification::assertNotSentTo($editor, NewLeadNotification::class);
        Notification::assertSentOnDemand(NewLeadNotification::class, fn ($n, $channels, AnonymousNotifiable $notifiable) => $notifiable->routes['mail'] === 'contact@aframedream.ma');
    }

    public function test_admin_resource_resolves_the_budget_label(): void
    {
        $this->postJson('/api/v1/leads', $this->leadPayload())->assertCreated();
        $this->signIn('sales');
        $id = Lead::firstOrFail()->id;
        $this->getJson("/api/v1/admin/leads/$id?locale=fr")->assertOk()
            ->assertJsonPath('data.budget_range', 'b2')
            ->assertJsonPath('data.budget_label', '250 000 – 500 000 MAD')
            ->assertJsonMissingPath('data.ip_hash');
    }

    public function test_investment_contact_creates_an_investor_lead(): void
    {
        $this->postJson('/api/v1/leads', $this->leadPayload(['source' => 'investment_contact', 'budget_range' => 'inv2']))->assertCreated();
        $this->assertSame('investor', Lead::firstOrFail()->type);
    }

    public function test_honeypot_returns_success_but_stores_nothing(): void
    {
        $this->postJson('/api/v1/leads', $this->leadPayload(['website' => 'http://spam.example']))
            ->assertCreated()->assertJsonStructure(['data' => ['reference', 'message']]);
        $this->assertSame(0, Lead::withTrashed()->count());
        Notification::assertNothingSent();
    }

    public function test_validation_rules_per_source(): void
    {
        // phone required except for the contact form
        $this->postJson('/api/v1/leads', $this->leadPayload(['phone' => null]))->assertStatus(422)->assertJsonValidationErrors('phone');
        $this->postJson('/api/v1/leads', $this->leadPayload(['source' => 'contact_form', 'phone' => null]))->assertCreated();
        // the contact form needs a message
        $this->postJson('/api/v1/leads', $this->leadPayload(['source' => 'contact_form', 'email' => 'b@example.com', 'message' => '']))
            ->assertStatus(422)->assertJsonValidationErrors('message');
        // consent and privacy version
        $this->postJson('/api/v1/leads', $this->leadPayload(['consent' => false, 'privacy_version' => null]))
            ->assertStatus(422)->assertJsonValidationErrors(['consent', 'privacy_version']);
        // unknown / staff-only sources are refused
        $this->postJson('/api/v1/leads', $this->leadPayload(['source' => 'manual']))->assertStatus(422)->assertJsonValidationErrors('source');
    }

    public function test_validation_messages_are_localized(): void
    {
        $fr = $this->postJson('/api/v1/leads', $this->leadPayload(['email' => 'not-an-email']), ['X-Locale' => 'fr'])->assertStatus(422)->json('errors.email.0');
        $ar = $this->postJson('/api/v1/leads', $this->leadPayload(['email' => 'not-an-email']), ['X-Locale' => 'ar'])->assertStatus(422)->json('errors.email.0');
        $this->assertNotSame($fr, $ar);
        $this->assertMatchesRegularExpression('/\p{Arabic}/u', $ar);
    }

    public function test_duplicate_submission_within_the_window_updates_the_existing_lead(): void
    {
        config(['site.leads.notify_emails' => ['ops@example.com']]);
        $this->postJson('/api/v1/leads', $this->leadPayload())->assertCreated();
        $this->postJson('/api/v1/leads', $this->leadPayload(['email' => 'YASMINE@example.com', 'city' => 'Essaouira']))->assertCreated();

        $this->assertSame(1, Lead::count());
        $lead = Lead::firstOrFail();
        $this->assertSame('Essaouira', $lead->city);
        $this->assertSame(1, $lead->meta['repeat_submissions'] ?? null);
        $this->assertSame(2, LeadActivity::where('lead_id', $lead->id)->where('type', 'system')->count());
        Notification::assertSentTimes(NewLeadNotification::class, 1); // the repeat does not notify again

        // other source → separate lead; outside the window → new lead
        $this->postJson('/api/v1/leads', $this->leadPayload(['source' => 'meeting_request']))->assertCreated();
        $this->travel(11)->minutes();
        $this->postJson('/api/v1/leads', $this->leadPayload())->assertCreated();
        $this->assertSame(3, Lead::count());
    }

    public function test_public_forms_are_rate_limited(): void
    {
        for ($i = 0; $i < 6; $i++) {
            $this->postJson('/api/v1/leads', $this->leadPayload(['email' => "p$i@example.com"]))->assertCreated();
        }
        $this->postJson('/api/v1/leads', $this->leadPayload(['email' => 'p7@example.com']))->assertStatus(429);
    }
}
