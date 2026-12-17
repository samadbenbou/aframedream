<?php

namespace App\Services\Pdf;

use App\Models\Invoice;
use App\Models\Quotation;
use App\Models\Setting;
use NumberFormatter;

/**
 * A4 quotation / invoice documents.
 * - render(): server-generated PDF (mPDF) with header, legal footer, page numbers, RTL for Arabic
 * - printHtml(): the same layout as a standalone A4 HTML page that opens the browser print dialog
 */
class DocumentPdfService
{
    public function kind(Quotation|Invoice $doc): string
    {
        return $doc instanceof Quotation ? 'quotation' : 'invoice';
    }

    public function filename(Quotation|Invoice $doc): string
    {
        $label = __('afd.pdf.'.$this->kind($doc), [], 'en');
        $number = $doc->number ?: ($label.'-draft-'.$doc->id);

        return 'A-FRAME-DREAM_'.preg_replace('/[^A-Za-z0-9\-_]/', '-', $number).'.pdf';
    }

    public static function money(mixed $amount, string $currency, string $locale): string
    {
        return self::amount($amount, $locale)."\u{00A0}".self::currencyLabel($currency, $locale);
    }

    /** Amount with exactly two decimals, without currency (line-item columns). */
    public static function amount(mixed $amount, string $locale): string
    {
        $fmtLocale = ['fr' => 'fr_MA', 'ar' => 'fr_MA', 'en' => 'en_GB', 'es' => 'es_ES'][$locale] ?? 'fr_MA';
        $f = new NumberFormatter($fmtLocale, NumberFormatter::DECIMAL);
        $f->setAttribute(NumberFormatter::MIN_FRACTION_DIGITS, 2);
        $f->setAttribute(NumberFormatter::MAX_FRACTION_DIGITS, 2);

        return str_replace(["\u{202F}", "\u{2009}"], "\u{00A0}", (string) $f->format((float) $amount));
    }

    public static function currencyLabel(string $currency, string $locale): string
    {
        return $locale === 'ar' && $currency === 'MAD' ? 'درهم' : $currency;
    }

    public static function number(mixed $value, string $locale, int $maxDecimals = 3): string
    {
        $fmtLocale = ['fr' => 'fr_MA', 'ar' => 'fr_MA', 'en' => 'en_GB', 'es' => 'es_ES'][$locale] ?? 'fr_MA';
        $f = new NumberFormatter($fmtLocale, NumberFormatter::DECIMAL);
        $f->setAttribute(NumberFormatter::MAX_FRACTION_DIGITS, $maxDecimals);

        return str_replace(["\u{202F}", "\u{2009}"], "\u{00A0}", (string) $f->format((float) $value));
    }

    public static function date($date, string $locale): string
    {
        if (! $date) {
            return '—';
        }
        $intl = ['fr' => 'fr_FR', 'ar' => 'ar_MA@numbers=latn', 'en' => 'en_GB', 'es' => 'es_ES'][$locale] ?? 'fr_FR';
        $f = new \IntlDateFormatter($intl, \IntlDateFormatter::LONG, \IntlDateFormatter::NONE, config('app.timezone'));

        return (string) $f->format($date instanceof \DateTimeInterface ? $date : new \DateTime((string) $date));
    }

    /** Company identity & legal mentions from CMS settings. */
    public function company(string $locale): array
    {
        $g = fn (string $k, $d = null) => Setting::get($k, $d, $locale);

        return [
            'name' => $g('company.legal_name') ?: $g('company.name', 'A-FRAME DREAM'),
            'brand' => $g('company.name', 'A-FRAME DREAM'),
            'legal_form' => $g('company.legal_form'),
            'capital' => $g('company.capital'),
            'address' => $g('company.address') ?: $g('contact.address', 'Gueliz, Marrakech 40000, Morocco'),
            'email' => $g('contact.email', 'contact@aframedream.ma'),
            'phone' => $g('contact.phone_display', '+212 604-537295'),
            'website' => preg_replace('#^https?://#', '', (string) config('site.frontend_url', config('app.url'))),
            'ice' => $g('company.ice'), 'rc' => $g('company.rc'), 'if' => $g('company.if'),
            'patente' => $g('company.patente'), 'cnss' => $g('company.cnss'),
            'bank_name' => $g('company.bank_name'), 'bank_rib' => $g('company.bank_rib'), 'bank_swift' => $g('company.bank_swift'),
            'footer_note' => $g('documents.footer_note'),
        ];
    }

    public function data(Quotation|Invoice $doc, bool $forPdf): array
    {
        $doc->loadMissing(['items', 'client', 'clientProject']);
        $l = in_array($doc->locale, ['fr', 'ar', 'en', 'es'], true) ? $doc->locale : 'fr';
        $kind = $this->kind($doc);
        $rtl = $l === 'ar';
        $termsKey = $kind === 'quotation' ? 'documents.quote_terms' : 'documents.invoice_terms';

        return [
            'doc' => $doc,
            'kind' => $kind,
            'l' => $l,
            'rtl' => $rtl,
            'start' => $rtl ? 'right' : 'left',
            'end' => $rtl ? 'left' : 'right',
            'forPdf' => $forPdf,
            'company' => $this->company($l),
            'client' => $doc->client,
            'items' => $doc->items,
            'breakdown' => $doc->taxBreakdown(),
            'defaultTerms' => Setting::get($termsKey, null, $l),
            'validityDays' => $doc instanceof Quotation && $doc->valid_until
                ? max(0, $doc->issue_date->diffInDays($doc->valid_until)) : (int) Setting::get('documents.quote_validity_days', 30),
            'paymentDays' => (int) Setting::get('documents.payment_terms_days', 30),
            'logo' => $forPdf ? Brand::logoForPdf() : Brand::logoDataUri(),
            'symbolSvg' => Brand::symbolSvg(),
            'money' => fn ($v) => self::money($v, $doc->currency ?: 'MAD', $l),
            'amount' => fn ($v) => self::amount($v, $l),
            'currencyLabel' => self::currencyLabel($doc->currency ?: 'MAD', $l),
            'num' => fn ($v) => self::number($v, $l),
            'date' => fn ($d) => self::date($d, $l),
            't' => fn (string $key, array $r = []) => __('afd.'.$key, $r, $l),
            'arabicFont' => MpdfFactory::arabicFont(),
        ];
    }

    public function render(Quotation|Invoice $doc): string
    {
        $data = $this->data($doc, true);
        $mpdf = MpdfFactory::make($data['l']);
        $title = __('afd.pdf.'.$data['kind'], [], $data['l']).' '.($doc->number ?? '');
        $mpdf->SetTitle(trim($title));
        $status = $doc->status;
        if ($status === 'draft' || $status === 'cancelled') {
            $mpdf->SetWatermarkText(mb_strtoupper(__('afd.pdf.'.($status === 'draft' ? 'draft' : 'cancelled'), [], $data['l'])), 0.06);
            $mpdf->showWatermarkText = true;
        }
        $mpdf->WriteHTML(view('pdf.document', $data)->render());

        return $mpdf->Output('', 'S');
    }

    public function printHtml(Quotation|Invoice $doc): string
    {
        return view('print.document', $this->data($doc, false))->render();
    }
}
