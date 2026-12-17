<?php

namespace App\Http\Controllers\Api\Admin;

use App\Models\Service;
use App\Support\Cms\Translatable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

class ServiceController extends CmsCrudController
{
    protected string $model = Service::class;

    protected bool $hasSlug = true;

    protected function rules(Request $request, ?Model $model): array
    {
        $req = $model === null;

        return Translatable::string('title', $req, 160)
            + Translatable::string('subtitle', false, 255)
            + Translatable::string('excerpt', false, 600)
            + Translatable::string('body', false, 60000)
            + Translatable::stringList('benefits')
            + Translatable::objectList('features', ['title', 'text'])
            + Translatable::string('seo_title', false, 160)
            + Translatable::string('seo_description', false, 320)
            + [
                'icon' => ['nullable', 'string', 'max:60', 'regex:/^[a-z0-9-]+$/'],
                'hero_image' => ['nullable', 'string', 'max:500'],
                'gallery' => ['nullable', 'array', 'max:60'],
                'gallery.*.path' => ['required_with:gallery', 'string', 'max:500'],
                'gallery.*.alt' => ['nullable', 'array'],
                'sort_order' => ['nullable', 'integer', 'min:0'],
                'is_featured' => ['nullable', 'boolean'],
            ];
    }
}
