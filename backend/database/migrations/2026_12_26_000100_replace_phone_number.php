<?php

use App\Models\InvestmentGuide;
use App\Services\Pdf\InvestmentGuideBuilder;
use App\Support\Cms\CmsCache;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Puts the new phone and WhatsApp number in the content of a site that already exists: settings, page texts and FAQs.
 * Only the old number is replaced; other edits made in the dashboard stay as they are.
 */
return new class extends Migration
{
    private const NUMBERS = ['604-537295' => '627-204690', '604537295' => '627204690'];

    private const COLUMNS = [
        'settings' => ['value'],
        'page_sections' => ['content', 'data'],
        'faqs' => ['question', 'answer'],
        'collection_items' => ['title', 'body', 'data'],
        'services' => ['subtitle', 'excerpt', 'body', 'benefits', 'features', 'seo_description'],
        'projects' => ['summary', 'body', 'facts', 'seo_description'],
        'blog_posts' => ['excerpt', 'body', 'seo_description'],
    ];

    public function up(): void
    {
        $this->replace(self::NUMBERS);
    }

    public function down(): void
    {
        $this->replace(array_flip(self::NUMBERS));
    }

    private function replace(array $numbers): void
    {
        foreach (self::COLUMNS as $table => $columns) {
            foreach (DB::table($table)->get(['id', ...$columns]) as $row) {
                $old = array_filter((array) $row, fn ($value, $column) => $column !== 'id' && $value !== null, ARRAY_FILTER_USE_BOTH);
                $changed = array_diff_assoc(array_map(fn ($value) => strtr($value, $numbers), $old), $old);
                if ($changed) {
                    DB::table($table)->where('id', $row->id)->update($changed);
                }
            }
        }
        CmsCache::bump();
        $this->renewGuides();
    }

    /** The guides made from the site's content have the number printed in them. Guides uploaded by hand are left alone. */
    private function renewGuides(): void
    {
        $guides = InvestmentGuide::query()->where('is_active', true)
            ->where('original_name', 'like', '%'.InvestmentGuideBuilder::GENERATED_SUFFIX)->get();
        foreach ($guides as $guide) {
            try {
                app(InvestmentGuideBuilder::class)->generate($guide->locale, $guide->version);
            } catch (Throwable $e) {
                report($e); // the previous guide stays available
            }
        }
    }
};
