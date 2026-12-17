<?php

namespace App\Http\Controllers\Api\Admin;

use App\Models\BlogPost;
use App\Support\Cms\Translatable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;

class BlogPostController extends CmsCrudController
{
    protected string $model = BlogPost::class;

    protected bool $hasSlug = true;

    protected array $with = ['category:id,name,slug', 'author:id,name'];

    protected string $defaultSort = '-published_at';

    protected function filter(Builder $query, Request $request): void
    {
        $query->when($request->filled('category_id'), fn ($q) => $q->where('blog_category_id', (int) $request->query('category_id')));
    }

    public function index(Request $request)
    {
        if (! $request->has('sort')) {
            $request->query->set('sort', '-published_at');
        }

        return parent::index($request);
    }

    protected function rules(Request $request, ?Model $model): array
    {
        return Translatable::string('title', $model === null, 200)
            + Translatable::string('excerpt', false, 800)
            + Translatable::string('body', false, 100000)
            + Translatable::string('seo_title', false, 160)
            + Translatable::string('seo_description', false, 320)
            + [
                'blog_category_id' => ['nullable', 'integer', 'exists:blog_categories,id'],
                'cover_image' => ['nullable', 'string', 'max:500'],
                'reading_minutes' => ['nullable', 'integer', 'min:1', 'max:120'],
                'published_at' => ['nullable', 'date'],
            ];
    }

    protected function prepare(array $data, ?Model $model): array
    {
        $data = parent::prepare($data, $model);
        if ($model === null) {
            $data['author_id'] = request()->user()?->id;
        }
        // Publishing without a date publishes now
        if (($data['status'] ?? $model?->status) === 'published' && empty($data['published_at']) && empty($model?->published_at)) {
            $data['published_at'] = now();
        }
        // Estimate reading time from the longest translation when not provided
        if (empty($data['reading_minutes']) && ! empty($data['body'])) {
            $words = max(array_map(fn ($b) => is_string($b) ? count(preg_split('/\s+/u', trim($b))) : 0, $data['body']) ?: [0]);
            $data['reading_minutes'] = max(1, (int) ceil($words / 200));
        }

        return $data;
    }
}
