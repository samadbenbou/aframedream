<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Resources\Cms\BlogCategoryCmsResource;
use App\Models\BlogCategory;
use App\Support\Cms\Translatable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

class BlogCategoryController extends CmsCrudController
{
    protected string $model = BlogCategory::class;

    protected string $resource = BlogCategoryCmsResource::class;

    protected string $titleField = 'name';

    protected bool $hasSlug = true;

    protected bool $hasPublication = false;

    protected function rules(Request $request, ?Model $model): array
    {
        return Translatable::string('name', $model === null, 120) + ['sort_order' => ['nullable', 'integer', 'min:0']];
    }

    protected function filter(Builder $query, Request $request): void
    {
        $query->withCount('posts');
    }

    public function index(Request $request)
    {
        $request->query->set('per_page', $request->query('per_page', 100));

        return parent::index($request);
    }

    public function destroy(string $id)
    {
        // Posts keep existing (blog_category_id is nulled by the FK)
        return parent::destroy($id);
    }
}
