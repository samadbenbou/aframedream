<?php

namespace App\Http\Resources\Public;

use App\Support\Cms\ImageUrl;
use Illuminate\Http\Request;

class ProjectDetailResource extends ProjectSummaryResource
{
    public array $related = [];

    public function toArray(Request $request): array
    {
        $facts = array_values(array_filter((array) ($this->t($request, 'facts') ?? []), fn ($f) => is_array($f) && ! empty($f['label'])));

        return parent::toArray($request) + [
            'body' => $this->t($request, 'body'),
            'gallery' => ImageUrl::gallery($this->gallery, $this->locale($request)),
            'facts' => array_map(fn ($f) => ['label' => (string) $f['label'], 'value' => (string) ($f['value'] ?? '')], $facts),
            'related' => ProjectSummaryResource::collection($this->related)->resolve($request),
            'seo' => [
                'title' => $this->t($request, 'seo_title') ?: $this->t($request, 'title'),
                'description' => $this->t($request, 'seo_description') ?: $this->t($request, 'summary'),
                'image' => ImageUrl::make($this->cover_image),
            ],
        ];
    }
}
