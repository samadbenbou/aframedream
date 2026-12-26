<?php

namespace Tests\Feature\Cms;

use App\Models\CollectionItem;
use App\Models\PageSection;
use App\Models\Setting;
use App\Services\Pdf\InvestmentGuideBuilder;
use Database\Seeders\ContentSeeder;
use Database\Seeders\SettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class StageCostsMigrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_an_existing_site_gets_costs_times_and_social_pages_and_keeps_its_own_values(): void
    {
        Storage::fake('public');
        $this->seed([SettingsSeeder::class, ContentSeeder::class]);
        // Back to the site as it was, with one cost already entered by the owner
        CollectionItem::query()->where('group', 'build_stages')->get()->each->update(['data' => ['image' => 'media/x.webp']]);
        $foundation = CollectionItem::query()->where('group', 'build_stages')->orderBy('sort_order')->skip(1)->first();
        $foundation->update(['data' => ['image' => 'media/x.webp', 'cost_min' => 60000, 'cost_max' => 60000]]);
        $build = PageSection::query()->where('page', 'investment')->where('key', 'build')->first();
        $build->update(['content' => array_map(fn ($c) => array_diff_key($c, ['note' => 1]), $build->content)]);
        Setting::query()->whereIn('key', ['social.youtube', 'social.linkedin'])->delete();
        Setting::put('social.facebook', 'https://www.facebook.com/mine', 'social', false, true);

        $migration = require database_path('migrations/2026_12_26_000900_add_stage_costs_and_social_pages.php');
        $migration->up();
        $migration->up(); // running it again changes nothing

        $page = $this->getJson('/api/v1/pages/investment?locale=en')->assertOk()
            ->assertJsonPath('data.collections.build_stages.0.data.icon', 'map-pin')
            ->assertJsonPath('data.collections.build_stages.0.data.cost_min', 25000)
            ->assertJsonPath('data.collections.build_stages.1.data.cost_min', 60000)
            ->assertJsonPath('data.collections.build_stages.1.data.weeks_max', 3);
        $this->assertStringContainsString('estimates', $page->json('data.sections.build.content.note'));
        $this->getJson('/api/v1/site?locale=en')->assertOk()
            ->assertJsonPath('data.social.facebook', 'https://www.facebook.com/mine')
            ->assertJsonPath('data.social.linkedin', 'https://www.linkedin.com/company/aframedreamma');
    }

    public function test_the_guide_is_made_with_and_without_costs(): void
    {
        Storage::fake('public');
        $this->seed([SettingsSeeder::class, ContentSeeder::class]);
        $this->assertStringStartsWith('%PDF', app(InvestmentGuideBuilder::class)->render('en', '1'));
        CollectionItem::query()->where('group', 'build_stages')->get()->each->update(['data' => null]);
        $this->assertStringStartsWith('%PDF', app(InvestmentGuideBuilder::class)->render('ar', '1'));
    }
}
