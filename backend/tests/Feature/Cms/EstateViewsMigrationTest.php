<?php

namespace Tests\Feature\Cms;

use App\Models\CollectionItem;
use App\Models\PageSection;
use Database\Seeders\ContentSeeder;
use Database\Seeders\SettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class EstateViewsMigrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_an_existing_site_gets_the_drone_pictures_after_the_key_figures(): void
    {
        Storage::fake('public');
        $this->seed([SettingsSeeder::class, ContentSeeder::class]);
        PageSection::query()->where('page', 'investment')->where('key', 'estate')->delete();
        CollectionItem::query()->where('group', 'estate_views')->delete();

        $migration = require database_path('migrations/2026_12_26_001400_add_estate_views.php');
        $migration->up();
        $migration->up(); // running it again changes nothing

        foreach (['fr', 'ar', 'en', 'es'] as $locale) {
            $page = $this->getJson("/api/v1/pages/investment?locale=$locale")->assertOk()->assertJsonCount(4, 'data.collections.estate_views');
            $this->assertSame(['hero', 'brief', 'estate', 'model'], array_slice($page->json('data.order'), 0, 4));
            $this->assertNotEmpty($page->json('data.sections.estate.content.note'));
        }
        foreach (CollectionItem::query()->where('group', 'estate_views')->get() as $item) {
            Storage::disk('public')->assertExists($item->data['image']);
        }
    }
}
