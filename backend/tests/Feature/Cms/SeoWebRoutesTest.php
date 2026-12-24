<?php

namespace Tests\Feature\Cms;

use Database\Seeders\ContentSeeder;
use Database\Seeders\SettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SeoWebRoutesTest extends TestCase
{
    use RefreshDatabase;

    private string $index;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([SettingsSeeder::class, ContentSeeder::class]);

        config(['site.frontend_url' => 'https://aframedream.ma']);
        $this->index = storage_path('framework/testing/spa-index-'.uniqid().'.html');
        @mkdir(dirname($this->index), 0775, true);
        file_put_contents($this->index, '<!doctype html><html lang="en"><head><meta charset="UTF-8" />'
            .'<title>Default</title><meta name="description" content="Default description" /><!--app-head--></head>'
            .'<body><div id="root"></div></body></html>');
        config(['site.spa_index_path' => $this->index]);
    }

    protected function tearDown(): void
    {
        @unlink($this->index);
        parent::tearDown();
    }

    public function test_spa_injects_localized_meta_tags(): void
    {
        $html = $this->get('/fr/services/construction-bois')->assertOk()->getContent();

        $this->assertStringContainsString('<html lang="fr" dir="ltr">', $html);
        $this->assertStringContainsString('<title>Construction bois à Marrakech et au Maroc — A-FRAME DREAM</title>', $html);
        $this->assertStringNotContainsString('<title>Default</title>', $html);
        $this->assertStringNotContainsString('Default description', $html);
        $this->assertStringContainsString('<link rel="canonical" href="https://aframedream.ma/fr/services/construction-bois">', $html);
        $this->assertStringContainsString('hreflang="es" href="https://aframedream.ma/es/servicios/construccion-en-madera"', $html);
        $this->assertStringContainsString('hreflang="x-default"', $html);
        $this->assertStringContainsString('property="og:title"', $html);
        $this->assertStringContainsString('application/ld+json', $html);

        $ar = $this->get('/ar')->assertOk()->getContent();
        $this->assertStringContainsString('<html lang="ar" dir="rtl">', $ar);
        $this->assertStringContainsString('"LocalBusiness"', $ar);
    }

    public function test_unknown_content_returns_404_and_admin_is_noindex(): void
    {
        $this->get('/en/services/does-not-exist')->assertNotFound();
        $this->assertStringContainsString('noindex', $this->get('/admin')->assertOk()->getContent());
        $this->get('/')->assertRedirect();
    }

    public function test_missing_build_returns_503_hint(): void
    {
        config(['site.spa_index_path' => storage_path('framework/testing/missing-index.html')]);
        $this->get('/en')->assertStatus(503)->assertSee('npm run build', false);
    }

    public function test_api_routes_are_not_caught_by_the_spa(): void
    {
        $this->getJson('/api/v1/nothing-here')->assertNotFound()->assertHeaderMissing('Content-Language', 'fr');
        $this->get('/up')->assertOk();
    }

    public function test_sitemap_lists_localized_urls_with_hreflang(): void
    {
        $response = $this->get('/sitemap.xml')->assertOk();
        $this->assertStringContainsString('xml', $response->headers->get('Content-Type'));
        $xml = $response->getContent();

        $this->assertStringContainsString('xmlns:xhtml="http://www.w3.org/1999/xhtml"', $xml);
        $this->assertStringContainsString('<loc>https://aframedream.ma/fr/services/construction-bois</loc>', $xml);
        $this->assertStringContainsString('hreflang="ar" href="https://aframedream.ma/ar/services/wooden-construction"', $xml);
        $this->assertStringContainsString('hreflang="x-default"', $xml);
        $this->assertStringContainsString('what-is-an-a-frame-house', $xml);
        $this->assertStringNotContainsString('/admin', $xml);

        $robots = $this->get('/robots.txt')->assertOk()->getContent();
        $this->assertStringContainsString('User-agent: *', $robots);
    }

    public function test_the_address_of_a_ticket_stays_out_of_search_engines(): void
    {
        $token = str_repeat('a', 48);
        $this->get("/fr/support/$token")->assertOk()->assertSee('noindex', false)->assertDontSee($token);
        $this->get('/sitemap.xml')->assertOk()->assertSee('/en/support', false);
    }
}
