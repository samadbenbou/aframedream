<?php

namespace App\Http\Resources\Public;

use App\Support\Cms\ImageUrl;
use Illuminate\Http\Request;

class ProjectSummaryResource extends LocalizedResource
{
    public function toArray(Request $request): array
    {
        $locale = $this->locale($request);
        $service = $this->relationLoaded('service') ? $this->service : null;

        return [
            'id' => $this->id,
            'slug' => $this->t($request, 'slug'),
            'title' => $this->t($request, 'title'),
            'summary' => $this->t($request, 'summary'),
            'location' => $this->t($request, 'location'),
            'year' => $this->year,
            'cover_image' => ImageUrl::make($this->cover_image),
            'service' => $service && ($this->preview($request) || $service->isPublishedIn($locale)) ? [
                'id' => $service->id,
                'slug' => $service->tr('slug', $locale, true),
                'title' => $service->tr('title', $locale, true),
            ] : null,
            'alternates' => $this->alternates($request),
        ];
    }
}
