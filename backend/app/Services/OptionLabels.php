<?php

namespace App\Services;

use App\Models\CollectionItem;
use App\Support\Locales;
use Illuminate\Support\Once;

/**
 * Resolves form option values (budget ranges, investment interests) to their localized labels.
 * Options are CMS collection items whose data.value is the stored key and title the label.
 */
final class OptionLabels
{
    public static function options(string $group, string $locale): array
    {
        return array_values(array_map(fn (CollectionItem $i) => [
            'value' => (string) ($i->data['value'] ?? $i->id),
            'label' => (string) ($i->tr('title', $locale, true) ?? ($i->data['value'] ?? '')),
        ], self::items($group)));
    }

    public static function label(?string $value, string $locale, array $groups = ['budget_options', 'contact_budget_options']): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }
        foreach ($groups as $group) {
            $item = self::items($group)[$value] ?? null;
            if ($item) {
                return $item->tr('title', Locales::isValid($locale) ? $locale : 'fr', true);
            }
        }

        return $value;
    }

    public static function exists(string $group, string $value): bool
    {
        return isset(self::items($group)[$value]);
    }

    /**
     * Memoized per request / queued job (Laravel flushes once() between jobs and tests).
     *
     * @return array<string, CollectionItem> keyed by option value
     */
    private static function items(string $group): array
    {
        return once(fn () => CollectionItem::query()->where('group', $group)->where('is_active', true)
            ->orderBy('sort_order')->orderBy('id')->get()
            ->keyBy(fn (CollectionItem $i) => (string) ($i->data['value'] ?? $i->id))->all());
    }

    public static function flush(): void
    {
        Once::flush();
    }
}
