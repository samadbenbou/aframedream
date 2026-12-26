<?php

use App\Models\CollectionItem;
use App\Models\Faq;
use App\Models\InvestmentGuide;
use App\Models\PageSection;
use App\Services\Pdf\InvestmentGuideBuilder;
use App\Support\Cms\CmsCache;
use Illuminate\Database\Migrations\Migration;

/**
 * Adds the investor's share (10% of the profits, not guaranteed) to a site that already has its content:
 * a key figure in place of the cabin sizes, the last step of the model and one question.
 * Texts edited in /admin stay.
 */
return new class extends Migration
{
    private const OLD_MODEL_TEXT = [
        'en' => 'Your share of the income is set in a signed agreement. It depends on real rentals and is not guaranteed.',
        'fr' => 'Votre part des revenus est fixée dans un accord signé. Elle dépend des locations réelles et n’est pas garantie.',
        'ar' => 'تُحدَّد حصتك من المداخيل في اتفاق موقَّع. وهي مرتبطة بالإيجارات الفعلية وغير مضمونة.',
        'es' => 'Su parte de los ingresos se fija en un acuerdo firmado. Depende de los alquileres reales y no está garantizada.',
    ];

    public function up(): void
    {
        if (! PageSection::query()->where('page', 'investment')->exists()) {
            return;
        }
        $this->keyFigure();
        $this->model();
        $this->question();
        CmsCache::bump();
        $this->renewGuides();
    }

    /** The texts can be edited in /admin. */
    public function down(): void {}

    private function keyFigure(): void
    {
        $new = (require database_path('seeders/content/collections.php'))['investment_facts'][3];
        $facts = CollectionItem::query()->where('group', 'investment_facts')->get();
        if ($facts->contains(fn ($fact) => ($fact->title['en'] ?? null) === $new['title']['en'])) {
            return;
        }
        $sizes = $facts->first(fn ($fact) => ($fact->title['en'] ?? null) === '4' && str_starts_with($fact->body['en'] ?? '', 'Cabin sizes'));
        if ($sizes) {
            $sizes->update($new);
        } else {
            CollectionItem::query()->create($new + ['group' => 'investment_facts', 'sort_order' => ($facts->max('sort_order') ?? -1) + 1, 'is_active' => true]);
        }
    }

    private function model(): void
    {
        $section = PageSection::query()->where('page', 'investment')->where('key', 'model')->first();
        if (! $section) {
            return;
        }
        $new = (require database_path('seeders/content/pages/investment.php'))['model']['content'];
        $content = $section->content;
        foreach (self::OLD_MODEL_TEXT as $locale => $old) {
            foreach ($content[$locale]['items'] ?? [] as $index => $item) {
                if (($item['text'] ?? null) === $old) {
                    $content[$locale]['items'][$index]['text'] = $new[$locale]['items'][3]['text'];
                }
            }
        }
        $section->update(['content' => $content]);
    }

    private function question(): void
    {
        $new = (require database_path('seeders/content/faqs.php'))['investment'][4];
        $existing = Faq::query()->where('context', 'investment')->orderBy('sort_order')->orderBy('id')->get();
        if ($existing->contains(fn (Faq $faq) => ($faq->question['en'] ?? null) === $new['question']['en'])) {
            return;
        }
        // Fifth, so that the four questions printed in the guide stay the same
        $position = $existing->count() > 4 ? $existing[4]->sort_order : ($existing->max('sort_order') ?? -1) + 1;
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
