<?php

namespace Tests\Feature\Cms;

use App\Http\Controllers\Web\SitemapController;
use App\Models\BlogPost;
use App\Models\CollectionItem;
use App\Models\GalleryItem;
use App\Models\Media;
use App\Models\PageSection;
use App\Models\Service;
use App\Models\Setting;
use Database\Seeders\ContentSeeder;
use Database\Seeders\MediaSeeder;
use Database\Seeders\SettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class MediaSeederTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Storage::fake('public');
        $this->seed([SettingsSeeder::class, ContentSeeder::class]);
    }

    public function test_it_installs_the_owner_visuals_and_fills_empty_image_fields(): void
    {
        $this->seed(MediaSeeder::class);

        Storage::disk('public')->assertExists('media/site/aframe-cabins-waterside-dusk.webp');
        Storage::disk('public')->assertExists('media/site/team-samad-benbou.webp');
        $this->assertSame(57, Media::count());
        $this->assertSame('media/site/unsplash-a-frame-cabin-forest-large.webp', PageSection::where('page', 'home')->where('key', 'hero')->first()->data['image']);
        $this->assertSame('media/site/aframe-cabins-waterside-dusk.webp', Setting::get('seo.og_image'));
        $this->assertGreaterThan(0, GalleryItem::where('collection', 'investment')->count());

        // gallery captions disclose that the renders are concept visuals
        $this->assertStringStartsWith('Concept visual', GalleryItem::first()->tr('caption', 'en'));
    }

    public function test_it_never_replaces_an_image_chosen_in_the_admin_and_is_idempotent(): void
    {
        $section = PageSection::where('page', 'home')->where('key', 'about')->first();
        $section->update(['data' => array_merge($section->data, ['image' => 'media/2026/12/chosen.jpg'])]);

        $this->seed(MediaSeeder::class);
        $this->seed(MediaSeeder::class);

        $this->assertSame('media/2026/12/chosen.jpg', $section->fresh()->data['image']);
        $this->assertSame(57, Media::count());
        $this->assertSame(13, GalleryItem::count());
    }

    public function test_every_service_gets_a_hero_image_and_a_captioned_gallery(): void
    {
        $this->seed(MediaSeeder::class);

        $services = Service::all();
        $this->assertCount(6, $services);
        foreach ($services as $service) {
            $this->assertNotEmpty($service->hero_image, $service->tr('title', 'en'));
            $this->assertCount(3, $service->gallery);
            $this->assertStringStartsWith('Illustrative photo', $service->gallery[0]['alt']['en']);
        }
    }

    public function test_the_content_snapshot_covers_every_language_and_copies_its_images(): void
    {
        $this->seed(MediaSeeder::class);
        $dir = sys_get_temp_dir().'/afd-snapshot-'.uniqid();

        try {
            $this->artisan('content:snapshot', ['--path' => $dir])->assertSuccessful();

            foreach (['fr', 'ar', 'en', 'es'] as $locale) {
                $raw = file_get_contents("$dir/content/$locale.json");
                $snapshot = json_decode($raw, true);
                $this->assertTrue($snapshot['site']['data']['offline']);
                $this->assertCount(6, $snapshot['site']['data']['navigation']['services']);
                foreach ($snapshot['blog']['data'] as $post) {
                    $this->assertArrayHasKey('blog/'.$post['slug'], $snapshot);
                }
                $this->assertStringNotContainsString('/storage/', $raw);
            }
            $sitemap = file_get_contents("$dir/sitemap.xml");
            $this->assertStringContainsString('<loc>https://aframedream.vercel.app/fr/blog/quand-partir-au-maroc</loc>', $sitemap);
            $this->assertStringContainsString('Sitemap: https://aframedream.vercel.app/sitemap.xml', file_get_contents("$dir/robots.txt"));
            $this->assertFileExists($dir.$snapshot['services']['data'][0]['hero_image']);
        } finally {
            File::deleteDirectory($dir);
        }
    }

    public function test_every_article_has_a_cover_and_its_internal_links_exist(): void
    {
        $this->seed(MediaSeeder::class);
        preg_match_all('#<loc>(.*?)</loc>#', app(SitemapController::class)->build(''), $m);

        foreach (BlogPost::all() as $post) {
            $this->assertNotEmpty($post->cover_image, $post->tr('title', 'en'));
            foreach (['fr', 'ar', 'en', 'es'] as $locale) {
                $body = $post->tr('body', $locale);
                $this->assertDoesNotMatchRegularExpression('/^# /m', $body);
                $this->assertLessThanOrEqual(160, mb_strlen($post->tr('seo_description', $locale)));
                preg_match_all('#\]\((/[^)]+)\)#', $body, $links);
                foreach ($links[1] as $link) {
                    $this->assertStringStartsWith("/$locale/", $link);
                    $this->assertContains($link, $m[1]);
                }
            }
        }
    }

    public function test_reference_figures_are_seeded_inactive_until_verified(): void
    {
        $stats = CollectionItem::where('group', 'stats')->get();

        $this->assertCount(4, $stats);
        $this->assertTrue($stats->every(fn ($s) => $s->is_active === false));

        $this->getJson('/api/v1/pages/about?locale=en')
            ->assertOk()
            ->assertJsonCount(0, 'data.collections.stats')
            ->assertJsonCount(2, 'data.collections.team_members');
    }

    public function test_booking_url_is_exposed_in_site_settings(): void
    {
        $this->getJson('/api/v1/site?locale=fr')
            ->assertOk()
            ->assertJsonPath('data.contact.booking_url', 'https://calendly.com/myaframedream/a-frame-investing');
    }
}
