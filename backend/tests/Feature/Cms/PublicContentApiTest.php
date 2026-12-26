<?php

namespace Tests\Feature\Cms;

use App\Models\PageSection;
use App\Models\Service;
use App\Models\User;
use App\Support\Cms\CmsCache;
use Database\Seeders\ContentSeeder;
use Database\Seeders\SettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicContentApiTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([SettingsSeeder::class, ContentSeeder::class]);
    }

    public function test_site_payload_is_localized_and_cacheable(): void
    {
        $response = $this->getJson('/api/v1/site?locale=en')->assertOk();

        $response->assertJsonPath('data.locale', 'en')
            ->assertJsonPath('data.dir', 'ltr')
            ->assertJsonPath('data.locales', ['fr', 'ar', 'en', 'es'])
            ->assertJsonPath('data.company.name', 'A-FRAME DREAM')
            ->assertJsonPath('data.contact.email', 'contact@aframedream.ma')
            ->assertJsonPath('data.contact.whatsapp_url', 'https://wa.me/212627204690')
            ->assertJsonPath('data.social.youtube', 'https://www.youtube.com/@aframedreamma')
            ->assertJsonCount(6, 'data.navigation.services')
            ->assertJsonPath('data.navigation.services.0.alternates.fr', 'construction-bois')
            ->assertJsonStructure(['data' => [
                'forms' => ['budget_options' => [['value', 'label']], 'contact_budget_options', 'investment_interests', 'privacy_version'],
                'seo' => ['default_title', 'default_description'], 'routes',
            ]]);

        $this->assertStringContainsString('no-cache', $response->headers->get('Cache-Control'));
        $this->assertStringContainsString('public', $response->headers->get('Cache-Control'));

        $this->getJson('/api/v1/site?locale=ar')->assertOk()
            ->assertJsonPath('data.dir', 'rtl')
            ->assertJsonPath('data.navigation.services.0.title', 'البناء بالخشب');
    }

    public function test_a_saved_edit_invalidates_the_browser_copy(): void
    {
        $etag = $this->getJson('/api/v1/pages/home?locale=fr')->assertOk()->headers->get('ETag');
        $this->assertNotEmpty($etag);
        $this->getJson('/api/v1/pages/home?locale=fr', ['If-None-Match' => $etag])->assertStatus(304);

        $hero = PageSection::where('page', 'home')->where('key', 'hero')->first();
        $this->actingAs(User::factory()->role('editor')->create());
        $this->putJson("/api/v1/admin/page-sections/{$hero->id}", ['content' => ['fr' => ['title' => 'Nouveau titre']]])->assertOk();

        $this->getJson('/api/v1/pages/home?locale=fr', ['If-None-Match' => $etag])->assertOk()
            ->assertJsonPath('data.sections.hero.content.title', 'Nouveau titre');
    }

    public function test_privacy_page_exposes_its_own_seo_title(): void
    {
        $this->assertNotEmpty($this->getJson('/api/v1/pages/privacy?locale=fr')->assertOk()->json('data.seo.title'));
    }

    public function test_page_sections_are_filtered_by_locale_publication(): void
    {
        PageSection::where('page', 'home')->where('key', 'intro')->update(['published_locales' => json_encode(['fr'])]);
        PageSection::where('page', 'home')->where('key', 'why')->update(['is_active' => false]);
        CmsCache::bump();

        $en = $this->getJson('/api/v1/pages/home?locale=en')->assertOk();
        $this->assertNotContains('intro', $en->json('data.order'));
        $this->assertNotContains('why', $en->json('data.order'));
        $this->assertSame('hero', $en->json('data.order.0'));
        $en->assertJsonPath('data.sections.hero.content.title', 'Design Your Escape.')
            ->assertJsonCount(6, 'data.data.featured_services')
            ->assertJsonCount(3, 'data.data.latest_posts')
            ->assertJsonStructure(['data' => ['collections' => ['why_choose', 'approach_steps', 'stats', 'testimonials'], 'seo' => ['title', 'description']]]);

        $fr = $this->getJson('/api/v1/pages/home?locale=fr')->assertOk();
        $this->assertContains('intro', $fr->json('data.order'));
        $this->assertNotContains('why', $fr->json('data.order'));

        $this->getJson('/api/v1/pages/unknown-page')->assertNotFound();
    }

    public function test_investment_page_exposes_market_data_project_and_faqs(): void
    {
        $this->getJson('/api/v1/pages/investment?locale=es')->assertOk()
            ->assertJsonCount(6, 'data.collections.market_indicators')
            ->assertJsonCount(2, 'data.collections.market_series')
            ->assertJsonCount(17, 'data.data.faqs')
            ->assertJsonPath('data.data.project.alternates.en', 'a-frame-nature-retreat-marrakech-essaouira')
            ->assertJsonStructure(['data' => ['collections' => ['market_series' => [['data' => ['points' => [['label', 'value']], 'source_url']]]]]]);
    }

    public function test_service_is_found_by_localized_slug_and_hidden_in_unpublished_locales(): void
    {
        $this->getJson('/api/v1/services/construction-bois?locale=fr')->assertOk()
            ->assertJsonPath('data.title', 'Construction Bois')
            ->assertJsonPath('data.alternates.es', 'construccion-en-madera')
            ->assertJsonStructure(['data' => ['body', 'benefits', 'features' => [['title', 'text']], 'faqs', 'related_projects', 'related_services', 'seo']]);

        // French slug does not resolve in English
        $this->getJson('/api/v1/services/construction-bois?locale=en')->assertNotFound();

        $service = Service::create([
            'slug' => ['fr' => 'pergolas', 'en' => 'pergolas'],
            'title' => ['fr' => 'Pergolas', 'en' => 'Pergolas'],
            'status' => 'published',
            'published_locales' => ['fr'],
        ]);
        CmsCache::bump();

        $this->getJson('/api/v1/services/pergolas?locale=fr')->assertOk()->assertJsonPath('data.alternates', ['fr' => 'pergolas']);
        $this->getJson('/api/v1/services/pergolas?locale=en')->assertNotFound();

        // Drafts are hidden, but visible in preview for CMS editors
        $service->update(['status' => 'draft']);
        CmsCache::bump();
        $this->getJson('/api/v1/services/pergolas?locale=fr')->assertNotFound();
        $this->getJson('/api/v1/services/pergolas?locale=fr&preview=1')->assertNotFound();

        $this->actingAs(User::factory()->role('editor')->create());
        $preview = $this->getJson('/api/v1/services/pergolas?locale=en&preview=1')->assertOk();
        $this->assertStringContainsString('no-store', $preview->headers->get('Cache-Control'));
    }

    public function test_blog_projects_faqs_and_collections(): void
    {
        $this->getJson('/api/v1/blog?locale=en')->assertOk()
            ->assertJsonCount(9, 'data')
            ->assertJsonPath('meta.total', 18)
            ->assertJsonStructure(['data' => [['slug', 'title', 'excerpt', 'published_at', 'reading_minutes', 'category' => ['slug', 'name'], 'alternates']], 'meta' => ['current_page', 'total']]);
        $this->getJson('/api/v1/blog?locale=es&category=arquitectura')->assertOk()->assertJsonCount(2, 'data');
        $this->getJson('/api/v1/blog/categories?locale=fr')->assertOk()->assertJsonCount(5, 'data');
        $this->getJson('/api/v1/blog/que-es-una-casa-a-frame?locale=es')->assertOk()
            ->assertJsonPath('data.title', '¿Qué es una casa A-Frame?');

        $this->getJson('/api/v1/projects?locale=ar')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/faqs?context=investment&locale=fr')->assertOk()->assertJsonCount(17, 'data');
        $this->getJson('/api/v1/collections/team_members?locale=en')->assertOk()->assertJsonCount(2, 'data');
        $this->getJson('/api/v1/collections/does_not_exist')->assertNotFound();
        $this->getJson('/api/v1/gallery')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_the_guide_email_notice_follows_the_mail_settings_despite_the_cache(): void
    {
        config(['mail.default' => 'log']);
        $this->getJson('/api/v1/site?locale=fr')->assertJsonPath('data.forms.guide_by_email', false);
        config(['mail.default' => 'smtp', 'mail.mailers.smtp.host' => 'smtp.example.com']);
        $this->getJson('/api/v1/site?locale=fr')->assertJsonPath('data.forms.guide_by_email', true);
    }
}
