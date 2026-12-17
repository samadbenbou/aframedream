<?php

namespace App\Support\Cms;

use App\Support\Locales;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;
use Illuminate\Validation\Validator;

/** Validation + normalization helpers for translatable JSON fields ({"fr": .., "ar": .., "en": .., "es": ..}). */
final class Translatable
{
    public const SLUG_REGEX = '/^[a-z0-9]+(?:-[a-z0-9]+)*$/';

    /** Rules for a translatable string field. */
    public static function string(string $field, bool $required = false, int $max = 255): array
    {
        $rules = [$field => [$required ? 'required' : 'nullable', 'array']];
        foreach (Locales::ALL as $l) {
            $rules["$field.$l"] = ['nullable', 'string', 'max:'.$max];
        }

        return $rules;
    }

    /** Rules for a translatable list of strings (e.g. benefits). */
    public static function stringList(string $field, int $maxItems = 30, int $max = 500): array
    {
        $rules = [$field => ['nullable', 'array']];
        foreach (Locales::ALL as $l) {
            $rules["$field.$l"] = ['nullable', 'array', 'max:'.$maxItems];
            $rules["$field.$l.*"] = ['nullable', 'string', 'max:'.$max];
        }

        return $rules;
    }

    /** Rules for a translatable list of {key: string} objects (e.g. features [{title, text}], facts [{label, value}]). */
    public static function objectList(string $field, array $keys, int $maxItems = 30, int $max = 2000): array
    {
        $rules = [$field => ['nullable', 'array']];
        foreach (Locales::ALL as $l) {
            $rules["$field.$l"] = ['nullable', 'array', 'max:'.$maxItems];
            foreach ($keys as $k) {
                $rules["$field.$l.*.$k"] = ['nullable', 'string', 'max:'.$max];
            }
        }

        return $rules;
    }

    public static function publication(bool $withStatus = true): array
    {
        $rules = [
            'published_locales' => ['nullable', 'array'],
            'published_locales.*' => ['string', 'in:'.implode(',', Locales::ALL)],
        ];
        if ($withStatus) {
            $rules['status'] = ['nullable', 'in:draft,published,archived'];
        }

        return $rules;
    }

    public static function slug(): array
    {
        $rules = ['slug' => ['nullable', 'array']];
        foreach (Locales::ALL as $l) {
            $rules["slug.$l"] = ['nullable', 'string', 'max:160', 'regex:'.self::SLUG_REGEX];
        }

        return $rules;
    }

    /**
     * After-validation hook: a language can only be published when the required field (title) is filled in it,
     * and at least one language must have a title.
     */
    public static function requireForPublished(Validator $validator, array $data, string $field = 'title'): void
    {
        $values = $data[$field] ?? [];
        $filled = array_filter(Locales::ALL, fn ($l) => is_string($values[$l] ?? null) && trim($values[$l]) !== '');
        if (! $filled) {
            $validator->errors()->add("$field.".Locales::DEFAULT, __('validation.required', ['attribute' => $field]));

            return;
        }
        foreach ((array) ($data['published_locales'] ?? []) as $l) {
            if (! in_array($l, $filled, true)) {
                $validator->errors()->add("$field.$l", "A translation of “{$field}” is required to publish in ".strtoupper($l).'.');
            }
        }
    }

    /** Drop unknown locale keys and trim strings. */
    public static function clean(mixed $value): array
    {
        if (! is_array($value)) {
            return [];
        }
        $out = [];
        foreach (Locales::ALL as $l) {
            if (! array_key_exists($l, $value)) {
                continue;
            }
            $v = $value[$l];
            if (is_string($v)) {
                $v = trim($v);
                $v = $v === '' ? null : $v;
            } elseif (is_array($v)) {
                $v = array_values(array_filter($v, fn ($item) => ! (is_string($item) && trim($item) === '') && $item !== null && $item !== []));
            }
            $out[$l] = $v;
        }

        return $out;
    }

    /**
     * Build unique per-locale slugs for a model. Missing slugs are generated from the title; Arabic (and any title
     * that cannot be transliterated) falls back to the English/French slug.
     */
    public static function slugs(string $modelClass, array $slugs, array $titles, ?int $ignoreId = null): array
    {
        $out = [];
        $base = [];
        foreach (['en', 'fr', 'es'] as $l) {
            if (! empty($slugs[$l]) || ! empty($titles[$l])) {
                $base[$l] = Str::slug($slugs[$l] ?? $titles[$l]);
            }
        }
        foreach (Locales::ALL as $l) {
            $candidate = isset($slugs[$l]) && $slugs[$l] !== '' ? Str::slug($slugs[$l]) : null;
            if (! $candidate && ! empty($titles[$l])) {
                $candidate = $l === 'ar' ? null : Str::slug($titles[$l]);
                if (! $candidate) {
                    $candidate = $base['en'] ?? $base['fr'] ?? $base['es'] ?? Str::slug(Str::ascii($titles[$l]));
                }
            }
            if (! $candidate) {
                continue;
            }
            $out[$l] = self::unique($modelClass, $l, Str::limit($candidate, 150, ''), $ignoreId);
        }

        return $out;
    }

    private static function unique(string $modelClass, string $locale, string $slug, ?int $ignoreId): string
    {
        $slug = trim($slug, '-') ?: 'item';
        $candidate = $slug;
        $i = 2;
        while (true) {
            /** @var Model $modelClass */
            $exists = $modelClass::query()
                ->where('slug->'.$locale, $candidate)
                ->when($ignoreId, fn ($q) => $q->whereKeyNot($ignoreId))
                ->exists();
            if (! $exists) {
                return $candidate;
            }
            $candidate = $slug.'-'.$i++;
        }
    }

    /** {fr: bool, ar: bool, en: bool, es: bool} — whether the given field is translated. */
    public static function status(Model $model, string $field = 'title'): array
    {
        $values = $model->getAttribute($field) ?? [];
        $out = [];
        foreach (Locales::ALL as $l) {
            $v = $values[$l] ?? null;
            $out[$l] = is_array($v) ? $v !== [] : (is_string($v) && trim($v) !== '');
        }

        return $out;
    }
}
