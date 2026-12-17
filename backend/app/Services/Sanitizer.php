<?php

namespace App\Services;

final class Sanitizer
{
    /** Plain text: strip tags and control characters, normalise whitespace, trim. */
    public static function text(?string $value, int $max = 255, bool $multiline = false): ?string
    {
        if ($value === null) {
            return null;
        }
        $value = preg_replace('#<(script|style)\b[^>]*>.*?</\1\s*>#is', '', $value) ?? '';
        $value = strip_tags($value);
        $value = preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $value) ?? '';
        $value = $multiline
            ? preg_replace("/[ \t]+/u", ' ', str_replace("\r\n", "\n", $value))
            : preg_replace('/\s+/u', ' ', $value);
        $value = trim((string) $value);

        return $value === '' ? null : mb_substr($value, 0, $max);
    }

    public static function email(?string $value): ?string
    {
        return $value === null ? null : mb_strtolower(trim($value));
    }

    public static function phone(?string $value): ?string
    {
        $value = self::text($value, 40);

        return $value === null ? null : (preg_replace('/[^0-9+()\-. ]/', '', $value) ?: null);
    }

    public static function country(?string $value): ?string
    {
        $value = $value === null ? null : strtoupper(trim($value));

        return $value && preg_match('/^[A-Z]{2}$/', $value) ? $value : null;
    }

    public static function url(?string $value, int $max = 500): ?string
    {
        if (! $value) {
            return null;
        }
        $value = trim($value);

        return filter_var($value, FILTER_VALIDATE_URL) && preg_match('#^https?://#i', $value) ? mb_substr($value, 0, $max) : null;
    }

    /** Keep only standard campaign parameters. */
    public static function utm(mixed $value): ?array
    {
        if (! is_array($value)) {
            return null;
        }
        $out = [];
        foreach (['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid', 'referrer'] as $k) {
            if (isset($value[$k]) && is_scalar($value[$k])) {
                $out[$k] = mb_substr(strip_tags((string) $value[$k]), 0, 200);
            }
        }

        return $out ?: null;
    }

    public static function ipHash(?string $ip): ?string
    {
        return $ip ? hash('sha256', $ip.'|'.config('app.key')) : null;
    }
}
