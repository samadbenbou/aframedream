<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\BlogCategory;
use App\Models\CollectionItem;
use App\Models\Faq;
use App\Models\GalleryItem;
use App\Models\PageSection;
use App\Models\Project;
use App\Models\Service;
use App\Support\Cms\CmsCache;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ReorderController extends Controller
{
    private const TYPES = [
        'services' => Service::class,
        'projects' => Project::class,
        'faqs' => Faq::class,
        'gallery-items' => GalleryItem::class,
        'collection-items' => CollectionItem::class,
        'page-sections' => PageSection::class,
        'blog-categories' => BlogCategory::class,
    ];

    /** POST /admin/reorder {type, ids: [3, 1, 2]} — sort_order follows the given order. */
    public function reorder(Request $request)
    {
        $data = $request->validate([
            'type' => ['required', 'in:'.implode(',', array_keys(self::TYPES))],
            'ids' => ['required', 'array', 'min:1', 'max:500'],
            'ids.*' => ['integer', 'distinct'],
        ]);
        $class = self::TYPES[$data['type']];
        DB::transaction(function () use ($class, $data) {
            foreach (array_values($data['ids']) as $position => $id) {
                $class::query()->whereKey($id)->update(['sort_order' => $position + 1]);
            }
        });
        CmsCache::bump();

        return response()->json(['data' => ['type' => $data['type'], 'ids' => array_values($data['ids'])]]);
    }
}
