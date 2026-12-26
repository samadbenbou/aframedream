<?php

use App\Models\CollectionItem;
use App\Models\Faq;
use App\Models\InvestmentGuide;
use App\Models\PageSection;
use App\Services\Pdf\InvestmentGuideBuilder;
use App\Support\Cms\CmsCache;
use Illuminate\Database\Migrations\Migration;

/** Adds "Where we want to build" (areas and land rules) and a question on taxes to the investment page and the guide of an existing site. */
return new class extends Migration
{
    public function up(): void
    {
        $sections = PageSection::query()->where('page', 'investment');
        if (! (clone $sections)->exists() || (clone $sections)->where('key', 'land')->exists()) {
            return;
        }
        $content = (require database_path('seeders/content/pages/investment.php'))['land']['content'];
        // After the location, or last when the page no longer has it
        $position = ((clone $sections)->where('key', 'location')->value('sort_order') ?? (clone $sections)->max('sort_order')) + 1;
        (clone $sections)->where('sort_order', '>=', $position)->increment('sort_order');
        PageSection::query()->create([
            'page' => 'investment', 'key' => 'land', 'content' => $content, 'data' => [], 'sort_order' => $position,
            'is_active' => true, 'published_locales' => array_keys($content),
        ]);
        if (! CollectionItem::query()->where('group', 'project_land')->exists()) {
            foreach ((require database_path('seeders/content/collections.php'))['project_land'] as $order => $item) {
                CollectionItem::query()->create($item + ['group' => 'project_land', 'sort_order' => $order, 'is_active' => true]);
            }
        }
        $this->taxQuestion();
        CmsCache::bump();
        $this->renewGuides();
    }

    public function down(): void
    {
        PageSection::query()->where('page', 'investment')->where('key', 'land')->delete();
        CollectionItem::query()->where('group', 'project_land')->delete();
        CmsCache::bump();
    }

    private function taxQuestion(): void
    {
        $new = (require database_path('seeders/content/faqs.php'))['investment'][5];
        $existing = Faq::query()->where('context', 'investment')->orderBy('sort_order')->orderBy('id')->get();
        if ($existing->contains(fn (Faq $faq) => ($faq->question['en'] ?? null) === $new['question']['en'])) {
            return;
        }
        // Sixth, so that the guide prints it
        $position = $existing->count() > 5 ? $existing[5]->sort_order : ($existing->max('sort_order') ?? -1) + 1;
        Faq::query()->where('context', 'investment')->where('sort_order', '>=', $position)->increment('sort_order');
        Faq::query()->create($new + [
            'context' => 'investment', 'sort_order' => $position, 'status' => 'published', 'published_locales' => array_keys($new['question']),
        ]);
    }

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
