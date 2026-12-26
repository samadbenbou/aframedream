<?php

namespace Tests\Feature\Cms;

use App\Models\CollectionItem;
use App\Models\Faq;
use App\Models\PageSection;
use Database\Seeders\ContentSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class InvestorPathMigrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_an_existing_site_gets_the_investor_path_and_keeps_its_own_texts(): void
    {
        Storage::fake('public');
        $this->seed(ContentSeeder::class);
        // Back to the site as it was, with a hero and a step rewritten by the owner
        PageSection::query()->where('page', 'investment')->whereIn('key', ['brief', 'build', 'estate', 'land', 'abroad'])->delete();
        CollectionItem::query()->whereIn('group', ['investment_facts', 'build_stages', 'investor_abroad'])->delete();
        Faq::query()->where('context', 'investment')->orderBy('sort_order')->limit(4)->get()->each->delete();
        PageSection::query()->create(['page' => 'investment', 'key' => 'booking', 'content' => [], 'data' => [], 'published_locales' => []]); // a section at the time
        foreach (['hero', 'who', 'overview', 'tour', 'model', 'location', 'market', 'features', 'gallery', 'process', 'booking', 'faq', 'cta', 'disclaimer'] as $order => $key) {
            PageSection::query()->where('page', 'investment')->where('key', $key)->update(['sort_order' => $order, 'is_active' => true]);
        }
        PageSection::query()->where('page', 'investment')->where('key', 'hero')->first()->update(['content' => ['fr' => ['title' => 'Mon titre']]]);
        CollectionItem::query()->where('group', 'investment_steps')->orderBy('sort_order')->first()->update(['title' => ['fr' => 'Mon étape']]);
        $questions = Faq::query()->where('context', 'investment')->count();

        $migration = require database_path('migrations/2026_12_26_000200_add_investor_path.php');
        $migration->up();
        $migration->up(); // running it again changes nothing

        $page = $this->getJson('/api/v1/pages/investment?locale=fr')->assertOk()
            ->assertJsonPath('data.sections.hero.content.title', 'Mon titre')
            ->assertJsonPath('data.collections.investment_steps.0.title', 'Mon étape')
            ->assertJsonCount(4, 'data.collections.investment_facts')
            ->assertJsonCount(6, 'data.collections.build_stages')
            ->assertJsonCount(4, 'data.collections.investor_abroad');
        $this->assertSame(array_values(array_diff(array_slice(config('cms.pages.investment'), 0, -3), ['estate', 'land'])), array_values(array_diff($page->json('data.order'), ['booking'])));
        $this->assertStringContainsString('build-stage-6-ready.webp', $page->json('data.collections.build_stages.5.data.image'));
        $this->assertSame($questions + 4, Faq::query()->where('context', 'investment')->count());
    }

    public function test_a_page_put_in_another_order_keeps_it(): void
    {
        Storage::fake('public');
        $this->seed(ContentSeeder::class);
        PageSection::query()->where('page', 'investment')->whereIn('key', ['brief', 'build', 'estate', 'land', 'abroad'])->delete();
        PageSection::query()->where('page', 'investment')->where('key', 'gallery')->update(['sort_order' => 1, 'is_active' => true]);

        (require database_path('migrations/2026_12_26_000200_add_investor_path.php'))->up();

        $order = $this->getJson('/api/v1/pages/investment?locale=ar')->assertOk()->json('data.order');
        $this->assertSame(['hero', 'brief', 'gallery', 'model', 'build'], array_slice($order, 0, 5));
    }

    public function test_the_land_section_follows_the_location(): void
    {
        Storage::fake('public');
        $this->seed(ContentSeeder::class);
        PageSection::query()->where('page', 'investment')->where('key', 'land')->delete();
        CollectionItem::query()->where('group', 'project_land')->delete();

        $migration = require database_path('migrations/2026_12_26_000700_add_project_land.php');
        $migration->up();
        $migration->up(); // running it again changes nothing

        $page = $this->getJson('/api/v1/pages/investment?locale=ar')->assertOk()->assertJsonCount(4, 'data.collections.project_land');
        $this->assertSame(array_slice(config('cms.pages.investment'), 0, -3), $page->json('data.order'));
    }
}
