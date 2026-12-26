<?php

use App\Models\CollectionItem;
use App\Models\Faq;
use App\Models\InvestmentGuide;
use App\Models\PageSection;
use App\Services\Pdf\InvestmentGuideBuilder;
use App\Support\Cms\CmsCache;
use Database\Seeders\MediaSeeder;
use Illuminate\Database\Migrations\Migration;

/**
 * Brings the investor path to a site that already has its content: key figures, construction stages, advice for
 * investors abroad, clearer steps and four questions. A new site gets them from the seeders.
 * Texts are replaced only where they are still the original ones (UNCHANGED); edits made in /admin stay.
 */
return new class extends Migration
{
    /** Fingerprints of the original texts */
    private const UNCHANGED = [
        'investment' => [
            'hero' => '43ae96cb3dabb131b668effca90759faa9749dd0',
            'model' => '45e6e523d8299727ff053a8190738f4a14b13d3b',
            'process' => '0d32aa8440881bea4c9459d9ab2c61074f2fa347',
        ],
        'guide' => ['hero' => '062639d4794a88c59c69fda55efe85bedc363dfd'],
    ];

    private const UNCHANGED_STEPS = '03193c1aebaa72a103dcd6c2d29100231c911c5d';

    private const OLD_ORDER = ['hero', 'who', 'overview', 'tour', 'model', 'location', 'market', 'features', 'gallery', 'process', 'booking', 'faq', 'cta', 'disclaimer'];

    /** new section => section it follows, on a page whose order was changed */
    private const NEW_SECTIONS = ['brief' => 'hero', 'build' => 'model', 'abroad' => 'location'];

    /** Replaced by the new sections; they can be shown again in /admin */
    private const HIDDEN = ['overview', 'features', 'gallery'];

    private const NEW_COLLECTIONS = ['investment_facts', 'build_stages', 'investor_abroad'];

    public function up(): void
    {
        if (! PageSection::query()->where('page', 'investment')->exists()) {
            return;
        }
        $pages = [
            'investment' => require database_path('seeders/content/pages/investment.php'),
            'guide' => (require database_path('seeders/content/pages/other.php'))['guide'],
        ];

        foreach (self::UNCHANGED as $page => $sections) {
            foreach ($sections as $key => $fingerprint) {
                $section = PageSection::query()->where('page', $page)->where('key', $key)->first();
                if ($section && $this->fingerprint($section->content) === $fingerprint) {
                    $section->update(['content' => $pages[$page][$key]['content']]);
                }
            }
        }
        $this->sections($pages['investment']);
        $this->collections(require database_path('seeders/content/collections.php'));
        $this->wordForRenting();
        $this->questions(array_slice((require database_path('seeders/content/faqs.php'))['investment'], 0, 4));
        CmsCache::bump();
        $this->renewGuides();
    }

    public function down(): void
    {
        PageSection::query()->where('page', 'investment')->whereIn('key', array_keys(self::NEW_SECTIONS))->delete();
        CollectionItem::query()->whereIn('group', self::NEW_COLLECTIONS)->delete();
        PageSection::query()->where('page', 'investment')->whereIn('key', self::HIDDEN)->update(['is_active' => true]);
        CmsCache::bump();
    }

    private function sections(array $content): void
    {
        $order = PageSection::query()->where('page', 'investment')->orderBy('sort_order')->orderBy('id')->pluck('key')->all();
        $original = $order === self::OLD_ORDER;
        foreach (self::NEW_SECTIONS as $key => $after) {
            if (in_array($key, $order, true)) {
                continue;
            }
            PageSection::query()->create([
                'page' => 'investment', 'key' => $key, 'content' => $content[$key]['content'], 'data' => [], 'sort_order' => 0,
                'is_active' => true, 'published_locales' => array_keys($content[$key]['content']),
            ]);
            $position = array_search($after, $order, true);
            array_splice($order, $position === false ? count($order) : $position + 1, 0, [$key]);
        }
        if ($original) {
            $order = config('cms.pages.investment');
            PageSection::query()->where('page', 'investment')->whereIn('key', self::HIDDEN)->update(['is_active' => false]);
        }
        foreach ($order as $position => $key) {
            PageSection::query()->where('page', 'investment')->where('key', $key)->update(['sort_order' => $position]);
        }
    }

    private function collections(array $content): void
    {
        $steps = CollectionItem::query()->where('group', 'investment_steps')->orderBy('sort_order')->orderBy('id')->get();
        if ($this->fingerprint($steps->map(fn ($step) => [$step->title, $step->body])->all()) === self::UNCHANGED_STEPS) {
            foreach ($steps as $index => $step) {
                $step->update(['title' => $content['investment_steps'][$index]['title'], 'body' => $content['investment_steps'][$index]['body']]);
            }
        }
        foreach (self::NEW_COLLECTIONS as $group) {
            if (CollectionItem::query()->where('group', $group)->exists()) {
                continue;
            }
            foreach ($content[$group] as $position => $item) {
                CollectionItem::query()->create($item + ['group' => $group, 'sort_order' => $position, 'is_active' => true]);
            }
        }
        (new MediaSeeder)->collection('build_stages');
    }

    private function questions(array $new): void
    {
        $existing = Faq::query()->where('context', 'investment')->get();
        if ($existing->contains(fn (Faq $faq) => ($faq->question['en'] ?? null) === $new[0]['question']['en'])) {
            return;
        }
        Faq::query()->where('context', 'investment')->increment('sort_order', count($new));
        foreach ($new as $position => $faq) {
            Faq::query()->create([
                'context' => 'investment', 'question' => $faq['question'], 'answer' => $faq['answer'], 'sort_order' => $position,
                'status' => 'published', 'published_locales' => array_keys($faq['question']),
            ]);
        }
    }

    /** "Rent" in the Arabic texts: the word used in Morocco is not the usual one in the Gulf. */
    private function wordForRenting(): void
    {
        $words = ['الكراء قصير المدة' => 'التأجير قصير المدة', 'المعدّة للكراء' => 'المعدّة للتأجير'];
        $replace = fn (mixed $value) => is_array($value) ? array_map(fn ($v) => json_decode(strtr(json_encode($v, JSON_UNESCAPED_UNICODE), $words), true), $value) : $value;
        PageSection::query()->where('page', 'home')->where('key', 'paths')->get()->each(fn ($row) => $row->update(['content' => $replace($row->content)]));
        Faq::query()->where('context', 'investment')->get()->each(fn ($row) => $row->update(['question' => $replace($row->question)]));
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

    private function fingerprint(mixed $value): string
    {
        $sort = function (mixed $value) use (&$sort) {
            if (is_array($value) && ! array_is_list($value)) {
                ksort($value);
            }

            return is_array($value) ? array_map($sort, $value) : $value;
        };

        return sha1(json_encode($sort($value)));
    }
};
