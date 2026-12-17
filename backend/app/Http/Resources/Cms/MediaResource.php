<?php

namespace App\Http\Resources\Cms;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MediaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'url' => url($this->url),
            'path' => $this->path,
            'original_name' => $this->original_name,
            'mime' => $this->mime,
            'size' => (int) $this->size,
            'width' => $this->width,
            'height' => $this->height,
            'alt' => (object) ($this->alt ?? []),
            'folder' => $this->folder,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
