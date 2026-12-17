<?php

namespace App\Http\Resources\Public;

use App\Support\Cms\ImageUrl;
use Illuminate\Http\Request;

class PostDetailResource extends PostSummaryResource
{
    public array $related = [];

    public function toArray(Request $request): array
    {
        return parent::toArray($request) + [
            'body' => $this->t($request, 'body'),
            'related' => PostSummaryResource::collection($this->related)->resolve($request),
            'seo' => [
                'title' => $this->t($request, 'seo_title') ?: $this->t($request, 'title'),
                'description' => $this->t($request, 'seo_description') ?: $this->t($request, 'excerpt'),
                'image' => ImageUrl::make($this->cover_image),
            ],
        ];
    }
}
