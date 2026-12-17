<?php

namespace App\Http\Resources\Public;

use App\Support\Cms\ImageUrl;
use Illuminate\Http\Request;

class GalleryItemResource extends LocalizedResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'type' => $this->type,
            'url' => ImageUrl::make($this->path),
            'video_url' => $this->video_url ? ImageUrl::make($this->video_url) : null,
            'caption' => $this->resource->tr('caption', $this->locale($request), true),
            'alt' => $this->resource->tr('alt', $this->locale($request), true),
            'category' => $this->category,
        ];
    }
}
