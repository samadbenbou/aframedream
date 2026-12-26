<?php

namespace Tests\Feature\Cms;

use App\Models\BlogPost;
use App\Support\Cms\SeoResolver;
use Database\Seeders\ContentSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class InvestorArticlesMigrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_a_site_in_use_gets_the_articles_once_and_keeps_its_own(): void
    {
        Storage::fake('public');
        $this->seed(ContentSeeder::class);
        $total = BlogPost::count();
        $migration = require database_path('migrations/2026_12_26_000100_add_investor_articles.php');
        $migration->down();
        $this->assertSame($total - 6, BlogPost::count());
        BlogPost::query()->whereSlug('what-is-an-a-frame-house', 'en')->first()->update(['title' => ['fr' => 'Mon titre']]);

        $migration->up();
        $migration->up(); // running it again changes nothing

        $this->assertSame($total, BlogPost::count());
        $this->assertSame('Mon titre', BlogPost::query()->whereSlug('what-is-an-a-frame-house', 'en')->first()->tr('title', 'fr'));
        $post = BlogPost::query()->whereSlug('how-to-invest-in-morocco-from-the-gulf', 'en')->first();
        Storage::disk('public')->assertExists($post->cover_image);
        foreach (['fr' => 'investissement', 'ar' => 'investment', 'en' => 'investment', 'es' => 'inversion'] as $locale => $category) {
            $this->getJson("/api/v1/blog?locale=$locale&category=$category")->assertOk()->assertJsonPath('data.0.slug', $post->slug[$locale]);
        }
    }

    public function test_the_profit_share_is_added_to_the_two_project_articles_once(): void
    {
        $this->seed(ContentSeeder::class);
        $slugs = ['how-to-invest-in-morocco-from-the-gulf', 'riad-apartment-or-cabins-tourism-investment-morocco'];
        $bodies = fn () => array_map(fn ($slug) => BlogPost::query()->whereSlug($slug, 'en')->first()->body, $slugs);
        $seeded = $bodies();
        $migration = require database_path('migrations/2026_12_26_000400_add_profit_share_to_investor_articles.php');

        $migration->down();
        foreach ($bodies() as $body) {
            foreach ($body as $text) {
                $this->assertDoesNotMatchRegularExpression('/\*\*10 ?%/u', $text);
            }
        }
        $migration->up();
        $migration->up(); // running it again changes nothing
        $this->assertSame($seeded, $bodies());
    }

    public function test_the_essaouira_road_is_added_to_the_land_article_once(): void
    {
        $this->seed(ContentSeeder::class);
        $body = fn () => BlogPost::query()->whereSlug('buying-land-in-morocco-as-a-foreigner', 'en')->first()->body;
        $seeded = $body();
        $migration = require database_path('migrations/2026_12_26_000600_add_essaouira_road_to_land_article.php');

        $migration->down();
        foreach ($body() as $text) {
            $this->assertStringNotContainsString('2-92-832', $text);
        }
        $migration->up();
        $migration->up(); // running it again changes nothing
        $this->assertSame($seeded, $body());
    }

    public function test_every_link_between_pages_leads_somewhere(): void
    {
        $this->seed(ContentSeeder::class);
        foreach (BlogPost::all() as $post) {
            foreach ($post->body as $locale => $body) {
                preg_match_all('#\]\((/[^)\s]+)\)#', $body, $links);
                foreach ($links[1] as $path) {
                    $this->assertStringStartsWith("/$locale/", $path, $post->slug['en']);
                    $this->assertSame(200, SeoResolver::resolve($path)['status'], "{$post->slug['en']} ($locale): $path");
                }
            }
        }
    }
}
