<?php

namespace App\Support\Cms;

use Illuminate\Support\Facades\Storage;

/**
 * CMS image fields store either a path relative to the public disk (media/2026/12/x.jpg)
 * or an absolute URL. The public API always returns absolute URLs.
 */
final class ImageUrl
{
    public static function make(?string $value): ?string
    {
        if ($value === null || trim($value) === '') {
            return null;
        }
        $value = trim($value);
        if (preg_match('#^(https?:)?//#i', $value) || str_starts_with($value, 'data:')) {
            return $value;
        }
        if (str_starts_with($value, '/')) {
            return url($value);
        }

        return url(Storage::disk('public')->url($value));
    }

    /** Resolve well-known image keys inside a free-form `data` array (recursively for lists). */
    public static function resolveData(?array $data): array
    {
        if (! $data) {
            return [];
        }
        $imageKeys = ['image', 'image_mobile', 'poster', 'background', 'og_image', 'photo', 'logo', 'video_file'];
        foreach ($data as $key => $value) {
            if (is_string($value) && in_array($key, $imageKeys, true)) {
                $data[$key] = self::make($value);
            } elseif ($key === 'images' && is_array($value)) {
                $data[$key] = array_values(array_filter(array_map(function ($img) {
                    if (is_string($img)) {
                        return ['url' => self::make($img), 'alt' => null];
                    }
                    if (is_array($img)) {
                        $img['url'] = self::make($img['url'] ?? $img['path'] ?? null);
                        unset($img['path']);

                        return $img['url'] ? $img : null;
                    }

                    return null;
                }, $value)));
            }
        }

        return $data;
    }

    /**
     * Gallery JSON stored on services/projects: [{"path": "...", "alt": {"fr": "..."}}] → [{url, alt}] for a locale.
     */
    public static function gallery(?array $gallery, string $locale): array
    {
        $out = [];
        foreach ($gallery ?? [] as $img) {
            $path = is_array($img) ? ($img['path'] ?? $img['url'] ?? null) : $img;
            $url = self::make(is_string($path) ? $path : null);
            if (! $url) {
                continue;
            }
            $alt = is_array($img) ? ($img['alt'] ?? null) : null;
            if (is_array($alt)) {
                $alt = $alt[$locale] ?? $alt['fr'] ?? $alt['en'] ?? null;
            }
            $out[] = ['url' => $url, 'alt' => $alt];
        }

        return $out;
    }
}
