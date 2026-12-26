<?php

namespace App\Services\Pdf;

use App\Models\CollectionItem;
use App\Models\Faq;
use App\Models\InvestmentGuide;
use App\Models\PageSection;
use App\Support\Cms\ContactDetails;
use App\Support\InvestorRegion;
use App\Support\Locales;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Throwable;

/**
 * Builds the short, illustrated A4 Investment Guide from CMS content (investment page sections, collections and first questions) in one
 * language, and registers it as the active guide for that language. It repeats what the page says and adds nothing:
 * no return is promised. The guide of a region adds the questions of investors who live there.
 */
class InvestmentGuideBuilder
{
    public const GENERATED_SUFFIX = '.generated.pdf';

    private ?array $icons = null;

    public function content(string $l, ?string $region = null): array
    {
        $sections = PageSection::query()->where('page', 'investment')->where('is_active', true)->get()
            ->mapWithKeys(fn (PageSection $s) => [$s->key => ['content' => (array) ($s->tr('content', $l, true) ?? []), 'data' => $s->data ?? []]])->all();

        $collection = fn (string $group) => CollectionItem::query()->where('group', $group)->where('is_active', true)
            ->orderBy('sort_order')->orderBy('id')->get()
            ->map(fn (CollectionItem $i) => ['title' => $i->tr('title', $l, true), 'body' => $i->tr('body', $l, true), 'data' => $i->data ?? []])
            ->filter(fn ($i) => $i['title'] || $i['body'] || ($i['data']['value'] ?? null) !== null)->values()->all();

        // The first questions only: the page has them all
        $questions = fn (string $context) => Faq::query()->where('context', $context)->publishedIn($l)->orderBy('sort_order')->orderBy('id')->limit(6)->get()
            ->map(fn (Faq $f) => ['q' => $f->tr('question', $l), 'a' => $f->tr('answer', $l)])
            ->filter(fn ($f) => $f['q'] && $f['a'])->values()->all();

        return [
            'sections' => $sections,
            'facts' => $collection('investment_facts'),
            'stages' => $collection('build_stages'),
            'land' => $collection('project_land'),
            'abroad' => $collection('investor_abroad'),
            'steps' => $collection('investment_steps'),
            'faqs' => $questions('investment'),
            'regional' => $region ? $questions(InvestorRegion::faqContext($region)) : [],
            'contact' => ContactDetails::for($l),
        ];
    }

    /** Render the PDF bytes for a locale, and for a region when its questions are filled in. */
    public function render(string $l, string $version, ?string $region = null): string
    {
        $data = $this->content($l, $region);
        $data['region'] = $data['regional'] ? $region : null;
        $last = end($data['stages']);
        $data['cover'] = $this->picture($last['data']['image'] ?? null, 900);
        $data['stages'] = array_map(fn ($stage) => $stage + [
            'image' => $this->picture($stage['data']['image'] ?? null, 900, 2.05),
            'cost' => $this->range($stage['data'], 'cost', $l),
            'time' => $this->range($stage['data'], 'weeks', $l),
        ], $data['stages']);
        $data['total'] = $this->total(array_column($data['stages'], 'data'), $l);
        $rtl = $l === 'ar';

        $mpdf = MpdfFactory::make($l, [
            'margin_left' => 0, 'margin_right' => 0, 'margin_top' => 0, 'margin_bottom' => 0,
            'margin_header' => 0, 'margin_footer' => 0,
        ]);
        $mpdf->SetTitle(__('afd.guide.kicker', [], $l).' — A-FRAME DREAM');
        $mpdf->SetSubject(__('afd.guide.title', [], $l));
        $html = view('pdf.investment-guide', $data + [
            'l' => $l,
            'rtl' => $rtl,
            'start' => $rtl ? 'right' : 'left',
            'end' => $rtl ? 'left' : 'right',
            'version' => $version,
            't' => fn (string $k, array $r = []) => __('afd.guide.'.$k, $r, $l),
            'icon' => fn (?string $name) => $this->icon($name),
            'md' => fn (?string $s) => PdfMarkdown::toHtml($s),
            'logoWhite' => Brand::logoForPdf(true),
            'logo' => Brand::logoForPdf(false),
            'arabicFont' => MpdfFactory::arabicFont(),
            'generatedOn' => DocumentPdfService::date(now(), $l),
        ])->render();

        // mPDF positions `position: fixed` layers when a WriteHTML pass ends, using the margins current at that
        // moment: the full-bleed cover is therefore written in its own pass, before the first margin-changing pagebreak.
        [$cover, $body] = array_pad(explode('<!--AFD:SPLIT-->', $html, 2), 2, '');
        preg_match('#<style>.*?</style>#s', $cover, $css);
        $mpdf->WriteHTML($cover.'</body></html>');
        if (trim($body) !== '') {
            $mpdf->WriteHTML('<html dir="'.($rtl ? 'rtl' : 'ltr').'"><head>'.($css[0] ?? '').'</head><body>'.$body);
        }

        return $mpdf->Output('', 'S');
    }

    /** Generate, store on the private disk and register as the active guide for the locale. */
    public function generate(string $l, ?string $version = null): InvestmentGuide
    {
        abort_unless(Locales::isValid($l), 422, 'Invalid locale');
        $version ??= now()->format('Y.m');
        $bytes = $this->render($l, $version);
        $path = 'guides/'.$l.'/aframedream-investment-guide-'.$l.'-'.str_replace('.', '-', $version).'-'.substr(md5($bytes), 0, 8).'.pdf';
        Storage::disk('local')->put($path, $bytes);

        return DB::transaction(function () use ($l, $version, $path, $bytes) {
            $guide = InvestmentGuide::query()->where('locale', $l)->where('original_name', 'like', '%'.self::GENERATED_SUFFIX)->latest('id')->first();
            $old = $guide?->file_path;
            InvestmentGuide::query()->where('locale', $l)->when($guide, fn ($q) => $q->whereKeyNot($guide->id))->update(['is_active' => false]);
            $guide ??= new InvestmentGuide(['locale' => $l, 'download_count' => 0]);
            $guide->fill([
                'title' => __('afd.guide.kicker', [], $l).' — A-FRAME DREAM',
                'version' => $version,
                'file_path' => $path,
                'original_name' => 'investment-guide-'.$l.self::GENERATED_SUFFIX,
                'size' => strlen($bytes),
                'is_active' => true,
            ])->save();
            if ($old && $old !== $path) {
                Storage::disk('local')->delete($old);
            }
            if ($old) {
                Storage::disk('local')->delete(array_map(fn (string $region) => $this->regionalPath($old, $region), InvestorRegion::ALL));
            }

            return $guide;
        });
    }

    /** Path of the guide for a region, made at the first request and kept until the guide changes. Uploaded guides are the same for everyone. */
    public function pathFor(InvestmentGuide $guide, ?string $region): string
    {
        if (! $region || ! str_ends_with((string) $guide->original_name, self::GENERATED_SUFFIX)) {
            return $guide->file_path;
        }
        $path = $this->regionalPath($guide->file_path, $region);
        try {
            if (! Storage::disk('local')->exists($path)) {
                Storage::disk('local')->put($path, $this->render($guide->locale, (string) $guide->version, $region));
            }

            return $path;
        } catch (Throwable $e) {
            report($e); // the general guide is better than no guide

            return $guide->file_path;
        }
    }

    private function regionalPath(string $path, string $region): string
    {
        return substr($path, 0, -4).'-'.$region.'.pdf';
    }

    /** "35 000 – 55 000 MAD" or "2 – 3 weeks", from the numbers of a construction stage; null when they are not filled in. */
    private function range(array $data, string $kind, string $l): ?string
    {
        $min = (int) ($data[$kind.'_min'] ?? 0);
        $max = (int) ($data[$kind.'_max'] ?? 0);
        if (! $min && ! $max) {
            return null;
        }
        $number = fn (int $n) => number_format($n, 0, '', $l === 'en' ? ',' : ($l === 'fr' ? "\u{00A0}" : '.'));
        $values = array_unique(array_filter([$min, $max]));

        return trans_choice('afd.guide.'.$kind.'_range', max($min, $max), ['range' => implode(' – ', array_map($number, $values))], $l);
    }

    /** The whole construction, only when every stage has its cost and time. */
    private function total(array $stages, string $l): ?array
    {
        $sum = [];
        foreach (['cost_min', 'cost_max', 'weeks_min', 'weeks_max'] as $key) {
            $values = array_filter(array_column($stages, $key));
            if (! $stages || count($values) !== count($stages)) {
                return null;
            }
            $sum[$key] = array_sum($values);
        }

        return ['cost' => $this->range($sum, 'cost', $l), 'time' => $this->range($sum, 'weeks', $l)];
    }

    /** The icons of the website (Lucide, ISC licence), drawn in the brand colour. */
    private function icon(?string $name): string
    {
        $this->icons ??= json_decode((string) file_get_contents(resource_path('icons/lucide.json')), true) ?: [];
        $shape = $this->icons[$name ?? ''] ?? null;

        return $shape ? '<img src="data:image/svg+xml;base64,'.base64_encode('<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><g fill="none" stroke="'.Brand::TAUPE.'" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'.$shape.'</g></svg>').'" style="width: 5.5mm; height: 5.5mm; vertical-align: middle;" />' : '';
    }

    /** A picture of the media library as a JPEG file at most $width pixels wide: the guide has to stay light to download. With $ratio, the bottom is cut off: the tip of the roof stays. */
    private function picture(?string $path, int $width, ?float $ratio = null): ?string
    {
        $bytes = $path ? Storage::disk('public')->get($path) : null;
        $image = $bytes ? @imagecreatefromstring($bytes) : false;
        if (! $image) {
            return null;
        }
        if (imagesx($image) > $width) {
            $image = imagescale($image, $width);
        }
        if ($ratio && ($height = (int) round(imagesx($image) / $ratio)) < imagesy($image)) {
            $image = imagecrop($image, ['x' => 0, 'y' => 0, 'width' => imagesx($image), 'height' => $height]);
        }
        $dir = storage_path('app/mpdf/pictures');
        if (! is_dir($dir)) {
            @mkdir($dir, 0775, true);
        }
        $file = $dir.'/'.md5($bytes).'-'.$width.($ratio ? '-'.$ratio : '').'.jpg';
        imagejpeg($image, $file, 84);

        return $file;
    }
}
