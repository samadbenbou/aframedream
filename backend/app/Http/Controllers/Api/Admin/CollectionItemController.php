<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Cms\CmsResource;
use App\Models\CollectionItem;
use App\Support\Cms\CmsCache;
use App\Support\Cms\Translatable;
use Illuminate\Http\Request;

class CollectionItemController extends Controller
{
    /** GET /admin/collections — groups with labels, data fields and counts. */
    public function groups()
    {
        $counts = CollectionItem::query()->selectRaw('`group`, count(*) as aggregate')->groupBy('group')->pluck('aggregate', 'group');
        $groups = collect(config('cms.collections'))->map(fn ($def, $group) => [
            'group' => $group,
            'label' => $def['label'],
            'data' => $def['data'],
            'count' => (int) ($counts[$group] ?? 0),
        ])->values();

        return response()->json(['data' => $groups]);
    }

    public function index(string $group)
    {
        $this->assertGroup($group);
        $items = CollectionItem::query()->where('group', $group)->orderBy('sort_order')->orderBy('id')->get();

        return CmsResource::collection($items);
    }

    public function store(Request $request, string $group)
    {
        $this->assertGroup($group);
        $data = $this->validateItem($request);
        $data['group'] = $group;
        $data['sort_order'] ??= (int) CollectionItem::query()->where('group', $group)->max('sort_order') + 1;
        $item = CollectionItem::create($data);
        CmsCache::bump();

        return (new CmsResource($item))->response()->setStatusCode(201);
    }

    public function update(Request $request, CollectionItem $collectionItem)
    {
        $collectionItem->update($this->validateItem($request, true));
        CmsCache::bump();

        return new CmsResource($collectionItem->fresh());
    }

    public function destroy(CollectionItem $collectionItem)
    {
        $collectionItem->delete();
        CmsCache::bump();

        return response()->noContent();
    }

    private function validateItem(Request $request, bool $partial = false): array
    {
        $data = $request->validate(
            Translatable::string('title', false, 300)
            + Translatable::string('body', false, 5000)
            + [
                'data' => ['nullable', 'array'],
                'data.points' => ['nullable', 'array', 'max:60'],
                'data.points.*.label' => ['required_with:data.points', 'string', 'max:40'],
                'data.points.*.value' => ['required_with:data.points', 'numeric'],
                'data.source_url' => ['nullable', 'url:http,https', 'max:500'],
                'data.cost_min' => ['nullable', 'integer', 'min:0', 'max:100000000'],
                'data.cost_max' => ['nullable', 'integer', 'min:0', 'max:100000000'],
                'data.weeks_min' => ['nullable', 'integer', 'min:0', 'max:520'],
                'data.weeks_max' => ['nullable', 'integer', 'min:0', 'max:520'],
                'sort_order' => ['nullable', 'integer', 'min:0'],
                'is_active' => ['nullable', 'boolean'],
            ]
        );
        foreach (['title', 'body'] as $f) {
            if (array_key_exists($f, $data)) {
                $data[$f] = Translatable::clean($data[$f]);
            }
        }
        if (! $partial) {
            $data += ['is_active' => true];
        }

        return $data;
    }

    private function assertGroup(string $group): void
    {
        abort_unless(array_key_exists($group, config('cms.collections', [])), 404, 'Unknown collection.');
    }
}
