<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Cache;

class Setting extends Model
{
    protected $fillable = ['key', 'group', 'value', 'is_translatable', 'is_public'];

    protected $casts = ['value' => 'array', 'is_translatable' => 'boolean', 'is_public' => 'boolean'];

    public const CACHE_KEY = 'settings.all';

    protected static function booted(): void
    {
        static::saved(fn () => Cache::forget(self::CACHE_KEY));
        static::deleted(fn () => Cache::forget(self::CACHE_KEY));
    }

    /** All settings as key => raw value (cached). */
    public static function allValues(): array
    {
        return Cache::rememberForever(self::CACHE_KEY, fn () => static::query()->pluck('value', 'key')->map(
            fn ($v) => is_string($v) ? json_decode($v, true) ?? $v : $v
        )->all());
    }

    /** Get a setting value; for translatable settings pass $locale to get the localized string. */
    public static function get(string $key, mixed $default = null, ?string $locale = null): mixed
    {
        $value = static::allValues()[$key] ?? null;
        if ($value === null) {
            return $default;
        }
        if ($locale !== null && is_array($value) && array_intersect(array_keys($value), \App\Support\Locales::ALL)) {
            foreach (\App\Support\Locales::fallbackChain($locale) as $l) {
                if (! empty($value[$l])) {
                    return $value[$l];
                }
            }

            return $default;
        }

        return $value;
    }

    public static function put(string $key, mixed $value, string $group = 'general', bool $translatable = false, bool $public = true): self
    {
        return static::updateOrCreate(['key' => $key], [
            'value' => $value, 'group' => $group, 'is_translatable' => $translatable, 'is_public' => $public,
        ]);
    }
}
