<?php

namespace App\Services\Pdf;

/** Brand assets for documents. */
final class Brand
{
    public const TAUPE = '#716B63';

    public const SAGE = '#B0AE8F';

    public const IVORY = '#F7F5F0';

    public const CHARCOAL = '#302E2A';

    public const SAND = '#D8CDBA';

    /**
     * Provisional symbol (three interlocking triangle outlines).
     * TODO(brand): when the official vector master is supplied, copy it to storage/app/brand/logo-primary.svg
     * (and logo-white.svg) — documents then use it automatically.
     */
    public static function symbolSvg(string $a = self::TAUPE, string $b = self::SAGE): string
    {
        return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 100" width="120" height="100"><g fill="none" stroke-width="3">'
            .'<path d="M48 10 L88 90 L8 90 Z" stroke="'.$a.'"/><path d="M72 10 L112 90 L32 90 Z" stroke="'.$b.'"/>'
            .'<path d="M60 52 L79 90 L41 90 Z" stroke="'.$a.'"/></g></svg>';
    }

    public static function officialLogoPath(bool $white = false): ?string
    {
        $path = storage_path('app/brand/'.($white ? 'logo-white.svg' : 'logo-primary.svg'));

        return is_file($path) ? $path : null;
    }

    /** File path usable in an mPDF <img> (official logo, or the provisional symbol written once to storage). */
    public static function logoForPdf(bool $white = false): array
    {
        if ($official = self::officialLogoPath($white)) {
            return ['path' => $official, 'official' => true];
        }
        $path = storage_path('app/brand/'.($white ? 'symbol-provisional-white.svg' : 'symbol-provisional.svg'));
        if (! is_file($path)) {
            @mkdir(dirname($path), 0775, true);
            file_put_contents($path, $white ? self::symbolSvg('#FFFFFF', '#FFFFFF') : self::symbolSvg());
        }

        return ['path' => $path, 'official' => false];
    }

    /** Data URI for HTML print views. */
    public static function logoDataUri(bool $white = false): array
    {
        $logo = self::logoForPdf($white);

        return ['src' => 'data:image/svg+xml;base64,'.base64_encode((string) file_get_contents($logo['path'])), 'official' => $logo['official']];
    }
}
