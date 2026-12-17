<?php

namespace App\Models\Concerns;

use App\Support\Locales;
use Illuminate\Database\Eloquent\Builder;

/**
 * Translatable JSON columns: {"fr": value, "ar": value, "en": value, "es": value}.
 * Declare `protected array $translatable = ['title', ...]` on the model; those columns are cast to arrays automatically.
 * Values may be strings or structured data (arrays of benefits, feature cards...).
 */
trait HasTranslations
{
    public function initializeHasTranslations(): void
    {
        $casts = array_fill_keys($this->getTranslatableAttributes(), 'array');
        if (in_array('published_locales', $this->getFillable(), true)) {
            $casts['published_locales'] = 'array';
        }
        $this->mergeCasts($casts);
    }

    public function getTranslatableAttributes(): array
    {
        return property_exists($this, 'translatable') ? $this->translatable : [];
    }

    /** Get a translation; with $fallback=true walks the fallback chain when the locale is empty. */
    public function tr(string $attribute, string $locale, bool $fallback = false): mixed
    {
        $values = $this->getAttribute($attribute) ?? [];
        if (! is_array($values)) {
            return $values;
        }
        $chain = $fallback ? Locales::fallbackChain($locale) : [$locale];
        foreach ($chain as $l) {
            if (array_key_exists($l, $values) && $values[$l] !== null && $values[$l] !== '' && $values[$l] !== []) {
                return $values[$l];
            }
        }

        return null;
    }

    /** All translatable attributes flattened for one locale. */
    public function localized(string $locale, bool $fallback = false): array
    {
        $out = [];
        foreach ($this->getTranslatableAttributes() as $attribute) {
            $out[$attribute] = $this->tr($attribute, $locale, $fallback);
        }

        return $out;
    }

    /** Which locales have a non-empty value for the given attribute (e.g. title) — used by the admin "translation status" UI. */
    public function translatedLocales(string $attribute = 'title'): array
    {
        $values = $this->getAttribute($attribute) ?? [];

        return array_values(array_filter(Locales::ALL, fn ($l) => ! empty($values[$l] ?? null)));
    }

    public function isPublishedIn(string $locale): bool
    {
        $status = $this->getAttribute('status');
        $published = $status === null || $status === 'published';
        $locales = $this->getAttribute('published_locales');

        return $published && (! is_array($locales) || in_array($locale, $locales, true));
    }

    /** Public visibility scope: status = published and locale listed in published_locales. */
    public function scopePublishedIn(Builder $query, string $locale): Builder
    {
        $table = $this->getTable();
        if (in_array('status', $this->getFillable(), true)) {
            $query->where($table.'.status', 'published');
        }
        if (in_array('is_active', $this->getFillable(), true)) {
            $query->where($table.'.is_active', true);
        }

        return $query->whereJsonContains($table.'.published_locales', $locale);
    }

    /** Find by localized slug: where slug->{locale} = ? */
    public function scopeWhereSlug(Builder $query, string $slug, string $locale): Builder
    {
        return $query->where('slug->'.$locale, $slug);
    }
}
