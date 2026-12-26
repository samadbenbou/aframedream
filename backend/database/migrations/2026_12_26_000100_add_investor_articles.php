<?php

use App\Models\BlogCategory;
use App\Models\BlogPost;
use App\Support\Cms\CmsCache;
use Database\Seeders\ContentSeeder;
use Database\Seeders\MediaSeeder;
use Illuminate\Database\Migrations\Migration;

/**
 * Adds the articles for investors to a site that already has its blog. A new site gets them from ContentSeeder.
 */
return new class extends Migration
{
    /** English addresses, the last one is shown first in the blog. */
    private const ARTICLES = [
        'riad-apartment-or-cabins-tourism-investment-morocco',
        'morocco-investment-incentives-for-tourism-projects',
        'world-cup-2030-investing-in-moroccan-tourism',
        'morocco-taxes-and-profit-transfers-for-foreign-investors',
        'buying-land-in-morocco-as-a-foreigner',
        'how-to-invest-in-morocco-from-the-gulf',
    ];

    public function up(): void
    {
        if (! BlogPost::query()->exists()) {
            return;
        }
        $content = require database_path('seeders/content/blog.php');
        $category = BlogCategory::query()->whereSlug('investment', 'en')->value('id')
            ?? BlogCategory::create($content['categories']['investment'] + ['sort_order' => (int) BlogCategory::query()->max('sort_order') + 1])->id;

        foreach ($content['posts'] as $post) {
            $slug = $post['slug']['en'];
            if (in_array($slug, self::ARTICLES, true) && ! BlogPost::query()->whereSlug($slug, 'en')->exists()) {
                ContentSeeder::createPost($post, $category)->update(['cover_image' => (new MediaSeeder)->coverPath($slug)]);
            }
        }
        CmsCache::bump();
    }

    public function down(): void
    {
        foreach (self::ARTICLES as $slug) {
            BlogPost::query()->whereSlug($slug, 'en')->first()?->delete();
        }
        CmsCache::bump();
    }
};
