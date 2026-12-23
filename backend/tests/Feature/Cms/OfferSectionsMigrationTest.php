<?php

namespace Tests\Feature\Cms;

use App\Models\PageSection;
use Database\Seeders\ContentSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class OfferSectionsMigrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_an_existing_site_gets_the_two_sections_and_keeps_its_own_content(): void
    {
        $this->seed(ContentSeeder::class);
        PageSection::query()->whereIn('key', ['paths', 'model'])->delete();
        // The owner moved the gallery to second place and rewrote the hero.
        PageSection::query()->where('page', 'home')->where('key', 'gallery')->update(['sort_order' => 1]);
        PageSection::query()->where('page', 'home')->where('key', 'hero')->first()->update(['content' => ['fr' => ['title' => 'Mon titre']]]);

        $migration = require database_path('migrations/2026_12_23_000400_add_offer_sections.php');
        $migration->up();
        $migration->up(); // running it again changes nothing

        $home = $this->getJson('/api/v1/pages/home?locale=fr')->assertOk();
        $this->assertSame(['hero', 'paths', 'gallery'], array_slice($home->json('data.order'), 0, 3));
        $home->assertJsonPath('data.sections.hero.content.title', 'Mon titre')->assertJsonCount(2, 'data.sections.paths.content.items');

        foreach (['fr', 'ar', 'en', 'es'] as $locale) {
            $page = $this->getJson("/api/v1/pages/investment?locale=$locale")->assertOk()->assertJsonCount(4, 'data.sections.model.content.items');
            $order = $page->json('data.order');
            $this->assertSame('model', $order[array_search('tour', $order, true) + 1]);
        }
    }
}
