<?php

namespace App\Services\Pdf;

use Mpdf\Config\ConfigVariables;
use Mpdf\Config\FontVariables;
use Mpdf\Mpdf;

/**
 * Configured mPDF instances (A4, brand fonts).
 * - Every language: the licensed Madani Arabic TTFs (they include Latin) when config('site.pdf.arabic_font_dir') has them.
 * - Without them, Latin uses Montserrat (OFL, resources/fonts/montserrat) and Arabic uses
 *   mPDF's bundled "XB Riyaz" (full Arabic shaping, OTL). Script runs are then routed automatically
 *   (autoScriptToLang + autoLangToFont), so mixed Arabic / Latin text renders correctly.
 */
class MpdfFactory
{
    public static function arabicFont(): string
    {
        return self::madaniDir() ? 'madani' : 'xbriyaz';
    }

    public static function latinFont(): string
    {
        return self::madaniDir() ? 'madani' : 'montserrat';
    }

    private static function madaniDir(): ?string
    {
        $dir = config('site.pdf.arabic_font_dir');

        return $dir && is_file(rtrim($dir, '/').'/MadaniArabic-Regular.ttf') ? rtrim($dir, '/') : null;
    }

    public static function make(string $locale = 'fr', array $overrides = []): Mpdf
    {
        $defaults = (new ConfigVariables)->getDefaults();
        $fontDefaults = (new FontVariables)->getDefaults();
        $fontDirs = [...$defaults['fontDir'], resource_path('fonts/montserrat')];
        $fontData = $fontDefaults['fontdata'] + [
            'montserrat' => ['R' => 'Montserrat-Regular.ttf', 'B' => 'Montserrat-SemiBold.ttf'],
            'montserratmedium' => ['R' => 'Montserrat-Medium.ttf', 'B' => 'Montserrat-Bold.ttf'],
            'montserratbold' => ['R' => 'Montserrat-Bold.ttf', 'B' => 'Montserrat-Bold.ttf'],
        ];
        if ($madani = self::madaniDir()) {
            $fontDirs[] = $madani;
            $bold = is_file($madani.'/MadaniArabic-Bold.ttf') ? 'MadaniArabic-Bold.ttf' : 'MadaniArabic-Regular.ttf';
            $fontData['madani'] = ['R' => 'MadaniArabic-Regular.ttf', 'B' => $bold, 'useOTL' => 0xFF, 'useKashida' => 75];
        }

        $tmp = storage_path('app/mpdf');
        if (! is_dir($tmp)) {
            @mkdir($tmp, 0775, true);
        }

        $rtl = $locale === 'ar';
        $mpdf = new Mpdf(array_merge([
            'mode' => 'utf-8',
            'format' => 'A4',
            'margin_left' => 16,
            'margin_right' => 16,
            'margin_top' => 30,
            'margin_bottom' => 24,
            'margin_header' => 10,
            'margin_footer' => 9,
            'fontDir' => $fontDirs,
            'fontdata' => $fontData,
            'default_font' => $rtl ? self::arabicFont() : self::latinFont(),
            'autoScriptToLang' => true,
            // mPDF would send Arabic runs to XB Riyaz; Madani covers both scripts, so no routing is needed with it.
            'autoLangToFont' => $madani === null,
            'useSubstitutions' => true,
            'tempDir' => $tmp,
            'img_dpi' => 150,
        ], $overrides));

        if ($rtl) {
            $mpdf->SetDirectionality('rtl');
        }
        $mpdf->SetCreator('A-FRAME DREAM');
        $mpdf->SetAuthor('A-FRAME DREAM');

        return $mpdf;
    }
}
