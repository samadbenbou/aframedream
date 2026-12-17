<?php

namespace App\Http\Resources\Cms;

use App\Support\Cms\ImageUrl;
use App\Support\Locales;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PageSectionCmsResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $content = $this->content ?? [];
        $status = [];
        foreach (Locales::ALL as $l) {
            $status[$l] = ! empty(array_filter((array) ($content[$l] ?? []), fn ($v) => $v !== null && $v !== '' && $v !== []));
        }

        return [
            'id' => $this->id,
            'page' => $this->page,
            'key' => $this->key,
            'content' => (object) $content,
            'data' => (object) ($this->data ?? []),
            'data_urls' => (object) ImageUrl::resolveData($this->data ?? []),
            'sort_order' => $this->sort_order,
            'is_active' => (bool) $this->is_active,
            'published_locales' => $this->published_locales ?? [],
            'translation_status' => $status,
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
