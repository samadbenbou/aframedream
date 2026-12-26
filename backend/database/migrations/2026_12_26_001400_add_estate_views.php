<?php

use App\Models\CollectionItem;
use App\Models\PageSection;
use App\Support\Cms\CmsCache;
use Database\Seeders\MediaSeeder;
use Illuminate\Database\Migrations\Migration;

/** Adds "The site from above" (3D drone film and pictures) to the investment page of an existing site. */
return new class extends Migration
{
    public function up(): void
    {
        $sections = PageSection::query()->where('page', 'investment');
        if (! (clone $sections)->exists() || (clone $sections)->where('key', 'estate')->exists()) {
            return;
        }
        $content = (require database_path('seeders/content/pages/investment.php'))['estate']['content'];
        // After the key figures, or second when the page no longer has them
        $position = ((clone $sections)->where('key', 'brief')->value('sort_order') ?? (clone $sections)->min('sort_order')) + 1;
        (clone $sections)->where('sort_order', '>=', $position)->increment('sort_order');
        PageSection::query()->create([
            'page' => 'investment', 'key' => 'estate', 'content' => $content, 'data' => [], 'sort_order' => $position,
            'is_active' => true, 'published_locales' => array_keys($content),
        ]);
        if (! CollectionItem::query()->where('group', 'estate_views')->exists()) {
            foreach ((require database_path('seeders/content/collections.php'))['estate_views'] as $order => $item) {
                CollectionItem::query()->create($item + ['group' => 'estate_views', 'sort_order' => $order, 'is_active' => true]);
            }
            (new MediaSeeder)->collection('estate_views');
        }
        CmsCache::bump();
    }

    public function down(): void
    {
        PageSection::query()->where('page', 'investment')->where('key', 'estate')->delete();
        CollectionItem::query()->where('group', 'estate_views')->delete();
        CmsCache::bump();
    }
};
