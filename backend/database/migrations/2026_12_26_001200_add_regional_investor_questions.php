<?php

use App\Models\Faq;
use App\Models\InvestmentGuide;
use App\Services\Pdf\InvestmentGuideBuilder;
use App\Support\Cms\CmsCache;
use App\Support\Locales;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\Schema;

/** Adds the questions of the regional investment guides to an existing site, and makes the first general question valid for every country. */
return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('faqs') || ! Faq::query()->exists()) {
            return; // new installation: the seeder adds them
        }
        foreach (require database_path('seeders/content/regional_faqs.php') as $context => $faqs) {
            if (Faq::query()->where('context', $context)->exists()) {
                continue;
            }
            foreach ($faqs as $order => $faq) {
                Faq::create($faq + ['context' => $context, 'sort_order' => $order, 'status' => 'published', 'published_locales' => Locales::ALL]);
            }
        }

        $first = (require database_path('seeders/content/faqs.php'))['investment'][0]['question'];
        Faq::query()->where('context', 'investment')->get()
            ->first(fn (Faq $faq) => ($faq->question['en'] ?? null) === 'Can I invest from the Gulf without living in Morocco?')
            ?->update(['question' => $first]);
        CmsCache::bump();

        // Guides made from the site's content are made again. Guides uploaded by hand stay.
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

    public function down(): void {}
};
