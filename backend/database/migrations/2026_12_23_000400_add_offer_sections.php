<?php

use App\Support\Cms\CmsCache;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Adds the sections that separate the two offers (own cabin / investment) to a site that already has its content.
 * A new site gets them from ContentSeeder. Existing sections keep their texts and order.
 */
return new class extends Migration
{
    /** page => [new section, section it follows] */
    private const SECTIONS = ['home' => ['paths', 'hero'], 'investment' => ['model', 'tour']];

    public function up(): void
    {
        foreach (self::SECTIONS as $page => [$key, $after]) {
            $rows = fn () => DB::table('page_sections')->where('page', $page);
            if (! $rows()->exists() || $rows()->where('key', $key)->exists()) {
                continue;
            }
            $position = $rows()->where('key', $after)->value('sort_order') ?? $rows()->max('sort_order');
            $content = (require database_path("seeders/content/pages/$page.php"))[$key]['content'];

            $rows()->where('sort_order', '>', $position)->increment('sort_order');
            DB::table('page_sections')->insert([
                'page' => $page,
                'key' => $key,
                'content' => json_encode($content, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR),
                'data' => '[]',
                'sort_order' => $position + 1,
                'is_active' => true,
                'published_locales' => json_encode(array_keys($content)),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
        CmsCache::bump();
    }

    public function down(): void
    {
        foreach (self::SECTIONS as $page => [$key]) {
            DB::table('page_sections')->where('page', $page)->where('key', $key)->delete();
        }
        CmsCache::bump();
    }
};
