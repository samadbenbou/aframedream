<?php

use App\Models\InvestmentGuide;
use App\Services\Pdf\InvestmentGuideBuilder;
use Illuminate\Database\Migrations\Migration;

/** Makes the guides again so that they use the Madani Arabic font. Guides uploaded by hand stay. */
return new class extends Migration
{
    public function up(): void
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

    public function down(): void {}
};
