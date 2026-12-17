<?php

namespace App\Http\Resources\Public;

use App\Support\Cms\ImageUrl;
use Illuminate\Http\Request;

class PostSummaryResource extends LocalizedResource
{
    public function toArray(Request $request): array
    {
        $locale = $this->locale($request);
        $category = $this->relationLoaded('category') ? $this->category : null;
        $author = $this->relationLoaded('author') ? $this->author : null;

        return [
            'id' => $this->id,
            'slug' => $this->t($request, 'slug'),
            'title' => $this->t($request, 'title'),
            'excerpt' => $this->t($request, 'excerpt'),
            'cover_image' => ImageUrl::make($this->cover_image),
            'published_at' => $this->published_at?->toIso8601String(),
            'reading_minutes' => (int) $this->reading_minutes,
            'category' => $category ? ['slug' => $category->tr('slug', $locale, true), 'name' => $category->tr('name', $locale, true)] : null,
            'author' => $author?->name,
            'alternates' => $this->alternates($request),
        ];
    }
}
