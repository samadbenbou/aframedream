<?php

namespace App\Http\Controllers\Api\Admin;

use App\Models\Project;
use App\Support\Cms\Translatable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

class ProjectController extends CmsCrudController
{
    protected string $model = Project::class;

    protected bool $hasSlug = true;

    protected array $with = ['service:id,title,slug'];

    protected function filter(Builder $query, Request $request): void
    {
        $query->when($request->filled('service_id'), fn ($q) => $q->where('service_id', (int) $request->query('service_id')));
    }

    protected function rules(Request $request, ?Model $model): array
    {
        return Translatable::string('title', $model === null, 160)
            + Translatable::string('summary', false, 800)
            + Translatable::string('body', false, 60000)
            + Translatable::string('location', false, 160)
            + Translatable::objectList('facts', ['label', 'value'], 20, 255)
            + Translatable::string('seo_title', false, 160)
            + Translatable::string('seo_description', false, 320)
            + [
                'service_id' => ['nullable', 'integer', 'exists:services,id'],
                'year' => ['nullable', 'integer', 'min:1990', 'max:2100'],
                'cover_image' => ['nullable', 'string', 'max:500'],
                'gallery' => ['nullable', 'array', 'max:80'],
                'gallery.*.path' => ['required_with:gallery', 'string', 'max:500'],
                'gallery.*.alt' => ['nullable', 'array'],
                'sort_order' => ['nullable', 'integer', 'min:0'],
                'is_featured' => ['nullable', 'boolean'],
            ];
    }
}
