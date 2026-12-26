<?php

namespace Tests\Feature\Guide;

use App\Mail\GuideLinkMail;
use App\Models\EmailPreference;
use App\Models\GuideDownload;
use App\Models\InvestmentGuide;
use App\Models\Lead;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class InvestmentGuideFlowTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('local');
        Notification::fake();
        Mail::fake();
        $this->seedBudgetOptions();
    }

    private function tokenFrom(string $url): string
    {
        return basename(parse_url($url, PHP_URL_PATH));
    }

    public function test_availability(): void
    {
        $this->getJson('/api/v1/investment-guide/availability')->assertOk()->assertJsonPath('data.available', false);
        $this->fakeGuide('ar');
        $this->getJson('/api/v1/investment-guide/availability')->assertJsonPath('data.available', true)->assertJsonPath('data.locales', ['ar']);
    }

    public function test_request_download_and_counters(): void
    {
        $guide = $this->fakeGuide('fr');

        $res = $this->postJson('/api/v1/investment-guide/request', $this->guidePayload())->assertCreated();
        $url = $res->json('data.download_url');
        $this->assertNotNull($url);
        $this->assertStringStartsWith('http', $url, 'absolute URL expected');
        $this->assertStringNotContainsString('guides/', $url, 'storage path must never be exposed');
        $this->assertSame('2026.12', $res->json('data.guide.version'));
        $this->assertNotNull($res->json('data.expires_at'));

        $lead = Lead::firstOrFail();
        $this->assertSame('investor', $lead->type);
        $this->assertSame('investment_guide', $lead->source);

        $token = $this->tokenFrom($url);
        $this->assertSame(48, strlen($token));
        $link = GuideDownload::firstOrFail();
        $this->assertSame(hash('sha256', $token), $link->token_hash, 'only the hash is stored');
        $this->assertDatabaseMissing('guide_downloads', ['token_hash' => $token]);

        $dl = $this->get($url)->assertOk();
        $this->assertSame('application/pdf', $dl->headers->get('Content-Type'));
        $this->assertStringContainsString('no-store', $dl->headers->get('Cache-Control'));
        $this->assertStringContainsString('.pdf', $dl->headers->get('Content-Disposition'));
        $this->assertStringStartsWith('%PDF', $dl->streamedContent());

        $this->assertSame(1, $link->fresh()->download_count);
        $this->assertNotNull($link->fresh()->first_downloaded_at);
        $this->assertSame(1, $guide->fresh()->download_count);
    }

    public function test_links_expire_and_are_limited(): void
    {
        $this->fakeGuide('fr');
        config(['site.guide.max_downloads_per_link' => 2]);
        $url = $this->postJson('/api/v1/investment-guide/request', $this->guidePayload())->json('data.download_url');

        $this->getJson($url)->assertOk();
        $this->getJson($url)->assertOk();
        $this->getJson($url)->assertStatus(410)->assertJsonStructure(['message']);

        $url2 = $this->postJson('/api/v1/investment-guide/request', $this->guidePayload())->json('data.download_url');
        $this->travel((int) config('site.guide.link_ttl_minutes') + 1)->minutes();
        $this->getJson($url2)->assertStatus(410);

        // Browser navigation is redirected to the localized guide page instead of a JSON error
        $this->get($url2, ['Accept' => 'text/html'])->assertRedirectContains('/fr/guide-investissement?link=expired');

        $this->getJson('/api/v1/investment-guide/download/'.str_repeat('a', 48))->assertNotFound();
    }

    public function test_repeat_request_reuses_the_lead_and_issues_a_fresh_link(): void
    {
        $this->fakeGuide('fr');
        $a = $this->postJson('/api/v1/investment-guide/request', $this->guidePayload())->json('data');
        $b = $this->postJson('/api/v1/investment-guide/request', $this->guidePayload(['phone' => '+33 7 00 00 00 00']))->json('data');

        $this->assertSame($a['reference'], $b['reference']);
        $this->assertNotSame($a['download_url'], $b['download_url']);
        $this->assertSame(1, Lead::count());
        $this->assertSame(2, GuideDownload::count());
    }

    public function test_without_any_guide_the_lead_is_still_captured(): void
    {
        $this->postJson('/api/v1/investment-guide/request', $this->guidePayload())
            ->assertCreated()->assertJsonPath('data.download_url', null)->assertJsonPath('data.guide', null);
        $this->assertSame(1, Lead::count());
        $this->assertSame(0, GuideDownload::count());
    }

    public function test_locale_fallback_and_email_option(): void
    {
        $this->fakeGuide('fr');
        $this->postJson('/api/v1/investment-guide/request', $this->guidePayload(['locale' => 'ar', 'send_email' => true]))
            ->assertCreated()->assertJsonPath('data.guide.locale', 'fr')->assertJsonPath('data.emailed', true);
        Mail::assertQueued(GuideLinkMail::class, fn (GuideLinkMail $m) => $m->hasTo('karim@example.com') && $m->locale === 'ar');
        $this->assertTrue(GuideDownload::firstOrFail()->emailed);
    }

    public function test_every_request_is_emailed_once_a_mail_server_is_set(): void
    {
        $this->fakeGuide('fr');
        config(['mail.default' => 'log']);
        $this->postJson('/api/v1/investment-guide/request', $this->guidePayload())->assertCreated()->assertJsonPath('data.emailed', false);
        Mail::assertNothingQueued();

        config(['mail.default' => 'smtp', 'mail.mailers.smtp.host' => 'smtp.example.com']);
        $this->postJson('/api/v1/investment-guide/request', $this->guidePayload())->assertCreated()->assertJsonPath('data.emailed', true);
        Mail::assertQueued(GuideLinkMail::class, 1);

        // Not to someone who unsubscribed: the page still gives the guide
        $this->post(EmailPreference::linkFor('karim@example.com', 'fr'));
        $this->postJson('/api/v1/investment-guide/request', $this->guidePayload())->assertCreated()->assertJsonPath('data.emailed', false);
        Mail::assertQueued(GuideLinkMail::class, 1);
    }

    public function test_guide_link_mail_renders_rtl_in_arabic(): void
    {
        $this->fakeGuide('ar');
        $this->postJson('/api/v1/investment-guide/request', $this->guidePayload(['locale' => 'ar', 'send_email' => true]))->assertCreated();
        Mail::assertQueued(GuideLinkMail::class, function (GuideLinkMail $mail) {
            $html = $mail->render();
            $this->assertStringContainsString('dir="rtl"', $html);
            $this->assertStringContainsString('/api/v1/investment-guide/download/', $html);
            $this->assertStringContainsString('alt="A-FRAME DREAM"', $html);
            $this->assertStringContainsString('wa.me/212627204690', $html);

            return true;
        });
    }

    public function test_guide_request_validation_and_honeypot(): void
    {
        $this->postJson('/api/v1/investment-guide/request', $this->guidePayload(['phone' => '', 'country' => '', 'consent' => false]))
            ->assertStatus(422)->assertJsonValidationErrors(['phone', 'country', 'consent']);
        $this->postJson('/api/v1/investment-guide/request', $this->guidePayload(['website' => 'bot']))->assertCreated()->assertJsonPath('data.download_url', null);
        $this->assertSame(0, Lead::count());
    }

    public function test_admin_upload_replace_and_stats(): void
    {
        $this->signIn('editor');
        $pdf = UploadedFile::fake()->create('guide-fr.pdf', 300, 'application/pdf');
        $id = $this->post('/api/v1/admin/investment-guides', ['locale' => 'fr', 'title' => 'Guide FR', 'version' => '2026.12', 'file' => $pdf, 'is_active' => 1], ['Accept' => 'application/json'])
            ->assertCreated()->assertJsonMissingPath('data.file_path')->json('data.id');
        $guide = InvestmentGuide::findOrFail($id);
        Storage::disk('local')->assertExists($guide->file_path);
        $this->assertStringStartsWith('guides/', $guide->file_path);

        $this->post('/api/v1/admin/investment-guides', ['locale' => 'fr', 'title' => 'Not a pdf', 'file' => UploadedFile::fake()->create('x.exe', 10, 'application/octet-stream')], ['Accept' => 'application/json'])
            ->assertStatus(422)->assertJsonValidationErrors('file');

        $old = $guide->file_path;
        $this->post("/api/v1/admin/investment-guides/$id/replace", ['file' => UploadedFile::fake()->create('v2.pdf', 200, 'application/pdf'), 'version' => '2027.01'], ['Accept' => 'application/json'])
            ->assertOk()->assertJsonPath('data.version', '2027.01');
        Storage::disk('local')->assertMissing($old);

        // a second active guide for the same locale deactivates the first
        $id2 = $this->post('/api/v1/admin/investment-guides', ['locale' => 'fr', 'title' => 'Guide FR v3', 'file' => UploadedFile::fake()->create('v3.pdf', 100, 'application/pdf'), 'is_active' => 1], ['Accept' => 'application/json'])->json('data.id');
        $this->assertFalse(InvestmentGuide::find($id)->is_active);
        $this->assertTrue(InvestmentGuide::find($id2)->is_active);

        // Stats from real records only
        $this->postJson('/api/v1/investment-guide/request', $this->guidePayload())->assertCreated();
        $url = $this->postJson('/api/v1/investment-guide/request', $this->guidePayload(['email' => 'second@example.com', 'country' => 'MA']))->json('data.download_url');
        $this->getJson($url)->assertOk();

        $stats = $this->getJson('/api/v1/admin/investment-guides-stats')->assertOk()->json('data');
        $this->assertSame(2, $stats['totals']['leads']);
        $this->assertSame(2, $stats['totals']['links_issued']);
        $this->assertSame(1, $stats['totals']['downloads']);
        $this->assertSame(1, $stats['totals']['unique_downloaders']);
        $this->assertEquals(50, $stats['totals']['download_rate']);
        $this->assertEquals(0, $stats['totals']['conversion_rate']);
        $this->assertSame(2, $stats['totals']['requests']);
        $this->assertNotEmpty($stats['by_country']);

        $this->getJson('/api/v1/admin/investment-guides-stats?country=MA')->assertJsonPath('data.totals.leads', 1);
        $this->get("/api/v1/admin/investment-guides/$id2/file")->assertOk()->assertHeader('Content-Type', 'application/pdf');

        $this->deleteJson("/api/v1/admin/investment-guides/$id2")->assertNoContent();
    }
}
