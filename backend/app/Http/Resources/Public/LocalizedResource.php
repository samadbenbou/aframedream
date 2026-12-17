<?php

namespace App\Http\Resources\Public;

use App\Support\Locales;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Base for public resources: resolves translatable attributes for the request locale.
 * In preview mode (?preview=1 for staff) missing translations fall back through the locale chain.
 */
abstract class LocalizedResource extends JsonResource
{
    protected function locale(Request $request): string
    {
        return (string) ($request->attributes->get('locale') ?? Locales::DEFAULT);
    }

    protected function preview(Request $request): bool
    {
        return (bool) $request->attributes->get('cms_preview', false);
    }

    protected function t(Request $request, string $attribute): mixed
    {
        return $this->resource->tr($attribute, $this->locale($request), $this->preview($request));
    }

    /** Slugs for every locale the entry is visible in (used for hreflang / language switcher). */
    protected function alternates(Request $request): array
    {
        $slugs = $this->resource->slug ?? [];
        $out = [];
        foreach (Locales::ALL as $l) {
            if (! empty($slugs[$l]) && ($this->preview($request) || $this->resource->isPublishedIn($l))) {
                $out[$l] = $slugs[$l];
            }
        }

        return $out;
    }
}
