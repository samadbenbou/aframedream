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
 * Builds the short, illustrated A4 Investment Guide from CMS content (investment page sections, collections and first questions) in one
 * language, and registers it as the active guide for that language. It repeats what the page says and adds nothing:
 * no return is promised.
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

        // The first questions only: the page has them all
        $faqs = Faq::query()->where('context', 'investment')->publishedIn($l)->orderBy('sort_order')->orderBy('id')->limit(6)->get()
            ->map(fn (Faq $f) => ['q' => $f->tr('question', $l), 'a' => $f->tr('answer', $l)])
            ->filter(fn ($f) => $f['q'] && $f['a'])->values()->all();

        return [
            'sections' => $sections,
            'facts' => $collection('investment_facts'),
            'stages' => $collection('build_stages'),
            'land' => $collection('project_land'),
            'abroad' => $collection('investor_abroad'),
            'steps' => $collection('investment_steps'),
            'faqs' => $faqs,
            'contact' => [
                'email' => Setting::get('contact.email', 'contact@aframedream.ma'),
                'phone' => Setting::get('contact.phone_display', '+212 627-204690'),
                'whatsapp' => Setting::get('contact.whatsapp', '212627204690'),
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
        $data['stages'] = array_map(fn ($stage) => $stage + ['image' => $this->picture($stage['data']['image'] ?? null, 900)], $data['stages']);
        $last = end($data['stages']);
        $data['cover'] = $last['image'] ?? null;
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

    /** A picture of the media library as a JPEG file at most $width pixels wide: the guide has to stay light to download. */
    private function picture(?string $path, int $width): ?string
    {
        $bytes = $path ? Storage::disk('public')->get($path) : null;
        $image = $bytes ? @imagecreatefromstring($bytes) : false;
        if (! $image) {
            return null;
        }
        if (imagesx($image) > $width) {
            $image = imagescale($image, $width);
        }
        $dir = storage_path('app/mpdf/pictures');
        if (! is_dir($dir)) {
            @mkdir($dir, 0775, true);
        }
        $file = $dir.'/'.md5($bytes).'-'.$width.'.jpg';
        imagejpeg($image, $file, 84);

        return $file;
    }
}
