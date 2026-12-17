<?php

namespace App\Http\Resources\Public;

use App\Support\Cms\ImageUrl;
use Illuminate\Http\Request;

class ServiceSummaryResource extends LocalizedResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'slug' => $this->t($request, 'slug'),
            'title' => $this->t($request, 'title'),
            'subtitle' => $this->t($request, 'subtitle'),
            'excerpt' => $this->t($request, 'excerpt'),
            'icon' => $this->icon,
            'hero_image' => ImageUrl::make($this->hero_image),
            'alternates' => $this->alternates($request),
        ];
    }
}
