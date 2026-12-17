<?php

namespace App\Http\Resources\Public;

use App\Support\Cms\ImageUrl;
use Illuminate\Http\Request;

/** Expects relations: faqs (filtered), and `related_projects` / `related_services` set via additional(). */
class ServiceDetailResource extends ServiceSummaryResource
{
    public array $relatedProjects = [];

    public array $relatedServices = [];

    public function toArray(Request $request): array
    {
        $locale = $this->locale($request);
        $features = array_values(array_filter((array) ($this->t($request, 'features') ?? []), fn ($f) => is_array($f) && ! empty($f['title'])));

        return parent::toArray($request) + [
            'body' => $this->t($request, 'body'),
            'benefits' => array_values(array_filter((array) ($this->t($request, 'benefits') ?? []), 'is_string')),
            'features' => array_map(fn ($f) => ['title' => (string) $f['title'], 'text' => (string) ($f['text'] ?? '')], $features),
            'gallery' => ImageUrl::gallery($this->gallery, $locale),
            'faqs' => FaqResource::collection($this->whenLoaded('faqs'))->resolve($request),
            'related_projects' => ProjectSummaryResource::collection($this->relatedProjects)->resolve($request),
            'related_services' => ServiceSummaryResource::collection($this->relatedServices)->resolve($request),
            'seo' => [
                'title' => $this->t($request, 'seo_title') ?: $this->t($request, 'title'),
                'description' => $this->t($request, 'seo_description') ?: $this->t($request, 'excerpt'),
                'image' => ImageUrl::make($this->hero_image),
            ],
        ];
    }
}
