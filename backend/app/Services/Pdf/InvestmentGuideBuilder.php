<?php

namespace App\Services\Pdf;

use App\Models\CollectionItem;
use App\Models\Faq;
use App\Models\InvestmentGuide;
use App\Models\PageSection;
use App\Models\Setting;
use App\Support\Locales;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;

/**
 * Builds the multi-page A4 Investment Guide brochure from CMS content (investment page sections,
 * collections and FAQs) in one language, and registers it as the active guide for that language.
 * Contains no return/ROI figures — only published market statistics with their sources.
 */
class InvestmentGuideBuilder
{
    public const GENERATED_SUFFIX = '.generated.pdf';

    public function content(string $l): array
    {
        $sections = PageSection::query()->where('page', 'investment')->where('is_active', true)->get()
            ->mapWithKeys(fn (PageSection $s) => [$s->key => ['content' => (array) ($s->tr('content', $l, true) ?? []), 'data' => $s->data ?? []]])->all();

        $collection = fn (string $group) => CollectionItem::query()->where('group', $group)->where('is_active', true)
            ->orderBy('sort_order')->orderBy('id')->get()
            ->map(fn (CollectionItem $i) => ['title' => $i->tr('title', $l, true), 'body' => $i->tr('body', $l, true), 'data' => $i->data ?? []])
            ->filter(fn ($i) => $i['title'] || $i['body'] || ($i['data']['value'] ?? null) !== null)->values()->all();

        $faqs = Faq::query()->where('context', 'investment')->where('status', 'published')->orderBy('sort_order')->get()
            ->filter(fn (Faq $f) => ! is_array($f->published_locales) || in_array($l, $f->published_locales, true) || $f->tr('question', $l))
            ->map(fn (Faq $f) => ['q' => $f->tr('question', $l, true), 'a' => $f->tr('answer', $l, true)])
            ->filter(fn ($f) => $f['q'] && $f['a'])->values()->all();

        return [
            'sections' => $sections,
            'highlights' => $collection('project_highlights'),
            'location' => $collection('location_highlights'),
            'indicators' => $collection('market_indicators'),
            'series' => $collection('market_series'),
            'features' => $collection('investment_features'),
            'steps' => $collection('investment_steps'),
            'team' => $collection('team_members'),
            'faqs' => $faqs,
            'contact' => [
                'email' => Setting::get('contact.email', 'contact@aframedream.ma'),
                'phone' => Setting::get('contact.phone_display', '+212 604-537295'),
                'whatsapp' => Setting::get('contact.whatsapp', '212604537295'),
                'address' => Setting::get('contact.address', 'Gueliz, Marrakech 40000, Morocco', $l),
                'handle' => Setting::get('social.handle', '@aframedreamma'),
                'website' => preg_replace('#^https?://#', '', (string) config('site.frontend_url', config('app.url'))),
            ],
        ];
    }

    /** Render the PDF bytes for a locale. */
    public function render(string $l, string $version): string
    {
        $data = $this->content($l);
        $data['charts'] = array_map(fn ($s) => $this->chartSvgPath($s, $l), $data['series']);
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

            return $guide;
        });
    }

    /** Vertical bar chart as an SVG file (mPDF renders SVG images natively). */
    private function chartSvgPath(array $series, string $l): ?string
    {
        $points = array_values(array_filter($series['data']['points'] ?? [], fn ($p) => isset($p['label'], $p['value']) && is_numeric($p['value'])));
        if (! $points) {
            return null;
        }
        if ($l === 'ar') {
            $points = array_reverse($points); // read right-to-left
        }
        $w = 520;
        $h = 210;
        $padTop = 26;
        $padBottom = 30;
        $max = max(array_map(fn ($p) => (float) $p['value'], $points)) ?: 1;
        $n = count($points);
        $slot = $w / $n;
        $barW = min(46, $slot * 0.56);
        $unit = (string) ($series['data']['unit'] ?? '');
        $svg = '<svg xmlns="http://www.w3.org/2000/svg" width="'.$w.'" height="'.$h.'" viewBox="0 0 '.$w.' '.$h.'">';
        $svg .= '<line x1="0" y1="'.($h - $padBottom).'" x2="'.$w.'" y2="'.($h - $padBottom).'" stroke="#D8CDBA" stroke-width="1"/>';
        foreach ($points as $i => $p) {
            $v = (float) $p['value'];
            $bh = ($h - $padTop - $padBottom) * ($v / $max);
            $x = $i * $slot + ($slot - $barW) / 2;
            $y = $h - $padBottom - $bh;
            $last = $i === ($l === 'ar' ? 0 : $n - 1);
            $svg .= '<rect x="'.round($x, 1).'" y="'.round($y, 1).'" width="'.round($barW, 1).'" height="'.round($bh, 1).'" fill="'.($last ? '#716B63' : '#B0AE8F').'"/>';
            $label = htmlspecialchars(rtrim(rtrim(number_format($v, 1, '.', ''), '0'), '.'), ENT_XML1);
            $svg .= '<text x="'.round($x + $barW / 2, 1).'" y="'.round($y - 7, 1).'" font-size="12" text-anchor="middle" fill="#302E2A" font-family="DejaVu Sans">'.$label.'</text>';
            $svg .= '<text x="'.round($x + $barW / 2, 1).'" y="'.($h - 10).'" font-size="11" text-anchor="middle" fill="#716B63" font-family="DejaVu Sans">'.htmlspecialchars((string) $p['label'], ENT_XML1).'</text>';
        }
        $svg .= '</svg>';
        $dir = storage_path('app/mpdf/charts');
        if (! is_dir($dir)) {
            @mkdir($dir, 0775, true);
        }
        $path = $dir.'/'.md5($svg).'.svg';
        file_put_contents($path, $svg);

        return $path;
    }
}
