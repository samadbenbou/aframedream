<?php

namespace App\Services\Pdf;

/**
 * Brand assets for documents (quotations, invoices, investment guide).
 *
 * The official logo ships in resources/brand (the owner's artwork: horizontal logo, symbol, and white versions for
 * dark backgrounds). A vector master can override it without a code change: copy logo-primary.svg /
 * logo-primary-white.svg / symbol.svg / symbol-white.svg to storage/app/brand.
 */
final class Brand
{
    public const TAUPE = '#716B63';

    public const SAGE = '#B0AE8F';

    public const IVORY = '#F7F5F0';

    public const CHARCOAL = '#302E2A';

    public const SAND = '#D8CDBA';

    /** Absolute file path of a brand asset: 'logo-primary' | 'symbol', optionally the white version. */
    public static function path(string $name = 'logo-primary', bool $white = false): string
    {
        $file = $name.($white ? '-white' : '');
        $override = storage_path('app/brand/'.$file.'.svg');

        return is_file($override) ? $override : resource_path('brand/'.$file.'.png');
    }

    /** File path usable in an mPDF <img>. */
    public static function logoForPdf(bool $white = false, string $name = 'logo-primary'): array
    {
        return ['path' => self::path($name, $white), 'official' => true];
    }

    /** Data URI for HTML print views (no extra request, works offline). */
    public static function logoDataUri(bool $white = false, string $name = 'logo-primary'): array
    {
        $path = self::path($name, $white);
        $mime = str_ends_with($path, '.svg') ? 'image/svg+xml' : 'image/png';

        return ['src' => 'data:'.$mime.';base64,'.base64_encode((string) file_get_contents($path)), 'official' => true];
    }
}
