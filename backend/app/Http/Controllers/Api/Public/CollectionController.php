<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Resources\Public\CollectionItemResource;
use App\Models\CollectionItem;
use App\Support\Cms\PublicResponse;
use Illuminate\Http\Request;

class CollectionController extends PublicController
{
    public function show(Request $request, string $group)
    {
        abort_unless(array_key_exists($group, config('cms.collections', [])), 404);
        $locale = $this->locale($request);
        $preview = $this->preview($request);

        $items = CollectionItem::query()->where('group', $group)->where('is_active', true)
            ->orderBy('sort_order')->orderBy('id')->get()
            ->filter(fn (CollectionItem $i) => $preview || filled($i->tr('title', $locale)) || (empty($i->title) && filled($i->data)))
            ->values();

        return PublicResponse::json(['data' => CollectionItemResource::collection($items)->resolve($request)], $preview);
    }
}
