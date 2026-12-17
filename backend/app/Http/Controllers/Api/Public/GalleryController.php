<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Resources\Public\GalleryItemResource;
use App\Models\GalleryItem;
use App\Support\Cms\PublicResponse;
use Illuminate\Http\Request;

class GalleryController extends PublicController
{
    public function index(Request $request)
    {
        $request->validate([
            'collection' => ['nullable', 'string', 'max:40'],
            'category' => ['nullable', 'string', 'max:40'],
        ]);
        $preview = $this->preview($request);

        $items = GalleryItem::query()->where('is_active', true)
            ->when($request->filled('collection'), fn ($q) => $q->where('collection', $request->query('collection')))
            ->when($request->filled('category'), fn ($q) => $q->where('category', $request->query('category')))
            ->orderBy('sort_order')->orderBy('id')->get();

        return PublicResponse::json(['data' => GalleryItemResource::collection($items)->resolve($request)], $preview);
    }
}
