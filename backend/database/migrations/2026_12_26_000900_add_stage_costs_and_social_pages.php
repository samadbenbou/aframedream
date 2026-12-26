<?php

use App\Models\CollectionItem;
use App\Models\InvestmentGuide;
use App\Models\PageSection;
use App\Models\Setting;
use App\Services\Pdf\InvestmentGuideBuilder;
use App\Support\Cms\CmsCache;
use Illuminate\Database\Migrations\Migration;

/** Gives the construction stages of an existing site an icon, an estimated cost and a duration, and adds the missing social pages. */
return new class extends Migration
{
    public function up(): void
    {
        $build = PageSection::query()->where('page', 'investment')->where('key', 'build')->first();
        if (! $build) {
            return;
        }
        foreach ((require database_path('seeders/content/collections.php'))['build_stages'] as $stage) {
            // Found by its title: stages may have been moved, renamed or removed
            $item = CollectionItem::query()->where('group', 'build_stages')->get()
                ->first(fn (CollectionItem $i) => ($i->title['en'] ?? null) === $stage['title']['en']);
            $item?->update(['data' => array_filter($item->data ?? [], fn ($v) => $v !== null && $v !== '') + $stage['data']]);
        }

        $content = $build->content;
        foreach ((require database_path('seeders/content/pages/investment.php'))['build']['content'] as $locale => $texts) {
            if (isset($content[$locale]) && empty($content[$locale]['note'])) {
                $content[$locale]['note'] = $texts['note'];
            }
        }
        $build->update(['content' => $content]);

        $defaults = require database_path('seeders/content/settings.php');
        foreach (['social.youtube', 'social.facebook', 'social.linkedin'] as $key) {
            if (! Setting::get($key)) {
                Setting::put($key, $defaults[$key], 'social', false, true);
            }
        }
        CmsCache::bump();
        $this->renewGuides();
    }

    public function down(): void {}

    /** Guides made from the site's content are made again. Guides uploaded by hand stay. */
    private function renewGuides(): void
    {
        $guides = InvestmentGuide::query()->where('is_active', true)
            ->where('original_name', 'like', '%'.InvestmentGuideBuilder::GENERATED_SUFFIX)->get();
        foreach ($guides as $guide) {
            try {
                app(InvestmentGuideBuilder::class)->generate($guide->locale);
            } catch (Throwable $e) {
                report($e); // the previous guide stays available
            }
        }
    }
};
