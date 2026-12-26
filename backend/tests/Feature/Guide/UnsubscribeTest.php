<?php

namespace Tests\Feature\Guide;

use App\Mail\GuideLinkMail;
use App\Models\EmailPreference;
use App\Models\GuideDownload;
use App\Models\Lead;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class UnsubscribeTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    public function test_the_email_carries_the_link_and_the_mail_program_header(): void
    {
        config(['mail.default' => 'array']);
        $lead = (new Lead)->forceFill(['full_name' => 'Karim', 'email' => 'Karim@Example.com', 'locale' => 'ar']);
        $download = (new GuideDownload)->forceFill(['locale' => 'ar', 'expires_at' => now()->addDay()]);
        Mail::to($lead->email)->sendNow(new GuideLinkMail($lead, $download, 'https://example.com/guide'));

        $message = app('mailer')->getSymfonyTransport()->messages()->first()->getOriginalMessage();
        $url = EmailPreference::linkFor('karim@example.com', 'ar');
        $this->assertSame('<'.$url.'>', $message->getHeaders()->get('List-Unsubscribe')->getBodyAsString());
        $this->assertStringContainsString(e($url), $message->getHtmlBody());
        $this->assertSame(1, EmailPreference::count());
    }

    public function test_opening_the_link_changes_nothing_and_the_button_unsubscribes(): void
    {
        $url = EmailPreference::linkFor('karim@example.com', 'ar');
        $this->get($url)->assertOk()->assertSee('karim@example.com')->assertSee('dir="rtl"', false);
        $this->assertFalse(EmailPreference::refuses('karim@example.com'));

        $this->post($url, ['List-Unsubscribe' => 'One-Click'])->assertOk();
        $this->assertTrue(EmailPreference::refuses(' Karim@example.com'));

        $this->post($url, ['action' => 'subscribe'])->assertOk();
        $this->assertFalse(EmailPreference::refuses('karim@example.com'));

        $this->get('/api/v1/email/'.str_repeat('a', 48))->assertNotFound();
    }

    public function test_documents_are_not_emailed_to_someone_who_unsubscribed(): void
    {
        Mail::fake();
        $this->signIn();
        $this->post(EmailPreference::linkFor('client@example.com', 'fr'));
        $document = $this->documentPayload($this->client(['email' => 'client@example.com']));
        $invoice = $this->postJson('/api/v1/admin/invoices', $document)->json('data.id');
        $this->postJson("/api/v1/admin/invoices/$invoice/issue")->assertOk();
        $quotation = $this->postJson('/api/v1/admin/quotations', $document)->json('data.id');

        $this->postJson("/api/v1/admin/invoices/$invoice/send")->assertStatus(422);
        $this->postJson("/api/v1/admin/quotations/$quotation/send")->assertStatus(422)->assertJsonPath('data.status', null);
        Mail::assertNothingQueued();
        $this->postJson("/api/v1/admin/invoices/$invoice/send", ['email' => 'other@example.com'])->assertOk();
    }
}
