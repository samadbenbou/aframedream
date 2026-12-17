<?php

namespace App\Http\Controllers\Api\Admin;

use App\Models\GalleryItem;
use App\Support\Cms\Translatable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

class GalleryItemController extends CmsCrudController
{
    protected string $model = GalleryItem::class;

    protected string $titleField = 'caption';

    protected bool $hasPublication = false;

    protected function filter(Builder $query, Request $request): void
    {
        $query->when($request->filled('collection'), fn ($q) => $q->where('collection', $request->query('collection')))
            ->when($request->filled('category'), fn ($q) => $q->where('category', $request->query('category')));
    }

    protected function validated(Request $request, ?Model $model): array
    {
        return $request->validate($this->rules($request, $model));
    }

    protected function rules(Request $request, ?Model $model): array
    {
        return Translatable::string('caption', false, 255)
            + Translatable::string('alt', false, 255)
            + [
                'collection' => [$model ? 'sometimes' : 'required', 'string', 'max:40', 'regex:/^[a-z_]+$/'],
                'category' => ['nullable', 'in:'.implode(',', GalleryItem::CATEGORIES)],
                'type' => ['nullable', 'in:image,video'],
                'path' => ['nullable', 'required_without:video_url', 'string', 'max:500'],
                'video_url' => ['nullable', 'required_if:type,video', 'string', 'max:500'],
                'sort_order' => ['nullable', 'integer', 'min:0'],
                'is_active' => ['nullable', 'boolean'],
            ];
    }
}
