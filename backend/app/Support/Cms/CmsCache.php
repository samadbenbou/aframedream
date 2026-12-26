<?php

namespace App\Support\Cms;

use App\Models\Setting;
use Closure;
use Illuminate\Support\Facades\Cache;

/**
 * Versioned cache for public CMS payloads. Every CMS write (admin controllers, seeders) calls CmsCache::bump(),
 * which invalidates all cached public responses at once without needing tagged caches.
 */
final class CmsCache
{
    private const VERSION_KEY = 'cms.version';

    public static function version(): int
    {
        return (int) Cache::get(self::VERSION_KEY, 1);
    }

    public static function bump(): void
    {
        Cache::forever(self::VERSION_KEY, self::version() + 1);
        Cache::forget(Setting::CACHE_KEY);
    }

    public static function remember(string $key, Closure $callback, int $ttlSeconds = 3600): mixed
    {
        // Per release: an answer built by the previous version of the code must not be served by the new one.
        return Cache::remember('cms:'.config('site.release').':v'.self::version().':'.$key, $ttlSeconds, $callback);
    }
}
