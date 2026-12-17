<?php

namespace App\Support;

use Illuminate\Http\Request;

final class Locales
{
    public const ALL = ['fr', 'ar', 'en', 'es'];
    public const DEFAULT = 'fr';

    public static function isValid(?string $locale): bool
    {
        return $locale !== null && in_array($locale, self::ALL, true);
    }

    /** Resolve the request locale: ?locale= → X-Locale header → Accept-Language → default. */
    public static function fromRequest(Request $request): string
    {
        foreach ([$request->query('locale'), $request->header('X-Locale')] as $candidate) {
            if (is_string($candidate) && self::isValid($candidate)) {
                return $candidate;
            }
        }
        $preferred = $request->getPreferredLanguage(self::ALL);

        return self::isValid($preferred) ? $preferred : self::DEFAULT;
    }

    /** Fallback chain used when a translation is missing (admin previews / documents only). */
    public static function fallbackChain(string $locale): array
    {
        return array_values(array_unique([$locale, self::DEFAULT, 'en', 'ar', 'es']));
    }

    public static function isRtl(string $locale): bool
    {
        return $locale === 'ar';
    }
}
