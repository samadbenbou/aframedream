<?php

use App\Models\CollectionItem;
use App\Models\Faq;
use App\Models\InvestmentGuide;
use App\Models\PageSection;
use App\Services\Pdf\InvestmentGuideBuilder;
use App\Support\Cms\CmsCache;
use Illuminate\Database\Migrations\Migration;

/** Says that the 10% of the profits is for each investor. Texts edited in /admin stay. */
return new class extends Migration
{
    private const TEXTS = [
        'The investor’s share of the project’s profits.' => 'Each investor’s share of the project’s profits.',
        'La part de l’investisseur dans les bénéfices du projet.' => 'La part de chaque investisseur dans les bénéfices du projet.',
        'حصة المستثمر من أرباح المشروع.' => 'حصة كل مستثمر من أرباح المشروع.',
        'La parte del inversor en los beneficios del proyecto.' => 'La parte de cada inversor en los beneficios del proyecto.',
        'You receive 10% of the project’s profits, as set in a signed agreement.' => 'Each investor receives 10% of the project’s profits, as set in a signed agreement.',
        'Vous recevez 10 % des bénéfices du projet, selon un accord signé.' => 'Chaque investisseur reçoit 10 % des bénéfices du projet, selon un accord signé.',
        'تحصل على 10% من أرباح المشروع وفق اتفاق موقَّع.' => 'يحصل كل مستثمر على 10% من أرباح المشروع وفق اتفاق موقَّع.',
        'Recibe el 10 % de los beneficios del proyecto, según un acuerdo firmado.' => 'Cada inversor recibe el 10 % de los beneficios del proyecto, según un acuerdo firmado.',
        '10% of the project’s profits. This is a share' => 'Each investor receives 10% of the project’s profits. This is a share',
        '10 % des bénéfices du projet. C’est une part' => 'Chaque investisseur reçoit 10 % des bénéfices du projet. C’est une part',
        '10% من أرباح المشروع. هذه حصة' => 'يحصل كل مستثمر على 10% من أرباح المشروع. هذه حصة',
        'El 10 % de los beneficios del proyecto. Es una parte' => 'Cada inversor recibe el 10 % de los beneficios del proyecto. Es una parte',
    ];

    public function up(): void
    {
        $section = PageSection::query()->where('page', 'investment')->where('key', 'model')->first();
        if (! $section) {
            return;
        }
        $section->update(['content' => $this->replace($section->content)]);
        CollectionItem::query()->where('group', 'investment_facts')->get()->each(fn ($fact) => $fact->update(['body' => $this->replace($fact->body)]));
        Faq::query()->where('context', 'investment')->get()->each(fn ($faq) => $faq->update(['answer' => $this->replace($faq->answer)]));
        CmsCache::bump();
        $this->renewGuides();
    }

    /** The texts can be edited in /admin. */
    public function down(): void {}

    /** Only a text that starts with the original sentence changes, so running this again does nothing. */
    private function replace(mixed $value): mixed
    {
        if (is_array($value)) {
            return array_map(fn ($item) => $this->replace($item), $value);
        }
        foreach (self::TEXTS as $old => $new) {
            if (is_string($value) && str_starts_with($value, $old)) {
                return $new.substr($value, strlen($old));
            }
        }

        return $value;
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
