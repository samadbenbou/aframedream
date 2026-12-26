<?php

namespace Tests\Feature\Cms;

use App\Support\Cms\CmsCache;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

/** What a CDN in front of the API may keep. */
class PublicCachingTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['site.cdn_cache_seconds' => 10]);
        $this->withHeaders(['Referer' => 'http://localhost:5173/fr']);
    }

    public function test_public_content_can_be_kept_and_sets_no_cookie(): void
    {
        $response = $this->getJson('/api/v1/services?locale=fr')->assertOk()
            ->assertHeader('CDN-Cache-Control', 'max-age=10, stale-while-revalidate=2592000');
        $this->assertSame([], $response->headers->getCookies());
        $this->assertStringNotContainsString('Accept-Language', (string) $response->headers->get('Vary'));

        $this->assertStringContainsString('Accept-Language', (string) $this->getJson('/api/v1/services')->headers->get('Vary'));
    }

    public function test_a_new_release_does_not_reuse_the_answers_of_the_previous_one(): void
    {
        config(['site.release' => 'old']);
        CmsCache::remember('site:fr', fn () => 'old answer');
        config(['site.release' => 'new']);
        $this->assertSame('new answer', CmsCache::remember('site:fr', fn () => 'new answer'));
    }

    public function test_previews_and_the_dashboard_are_never_kept(): void
    {
        $this->signIn();
        $preview = $this->getJson('/api/v1/services?locale=fr&preview=1')->assertOk()->assertHeaderMissing('CDN-Cache-Control');
        $this->assertStringContainsString('no-store', (string) $preview->headers->get('Cache-Control'));
        $this->assertNotSame([], $preview->headers->getCookies());
        $this->getJson('/api/v1/auth/me')->assertOk()->assertHeaderMissing('CDN-Cache-Control');
    }

    public function test_the_daily_tasks_can_be_called_from_outside(): void
    {
        $this->getJson('/api/v1/daily-tasks')->assertOk()->assertExactJson(['data' => ['ok' => true]]);
    }
}
