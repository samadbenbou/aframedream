<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Resources\Public\PostDetailResource;
use App\Http\Resources\Public\PostSummaryResource;
use App\Models\BlogCategory;
use App\Models\BlogPost;
use App\Support\Cms\PublicResponse;
use Illuminate\Http\Request;

class BlogController extends PublicController
{
    public function index(Request $request)
    {
        $locale = $this->locale($request);
        $preview = $this->preview($request);
        $perPage = min(max((int) $request->query('per_page', 9), 1), 50);

        $categoryId = null;
        if ($request->filled('category')) {
            $categoryId = BlogCategory::query()->whereSlug((string) $request->query('category'), $locale)->value('id');
            if (! $categoryId) {
                $categoryId = -1; // unknown category → empty result
            }
        }

        $posts = $this->visible($locale, $preview)
            ->when($categoryId, fn ($q) => $q->where('blog_category_id', $categoryId))
            ->with(['category', 'author'])
            ->orderByDesc('published_at')->orderByDesc('id')
            ->paginate($perPage)->withQueryString();

        $response = PostSummaryResource::collection($posts)->response($request);
        $response->headers->set('Cache-Control', $preview ? 'private, no-store' : 'public, max-age=300, stale-while-revalidate=600');

        return $response;
    }

    public function categories(Request $request)
    {
        $locale = $this->locale($request);
        $preview = $this->preview($request);

        $counts = $this->visible($locale, $preview)
            ->selectRaw('blog_category_id, count(*) as aggregate')->groupBy('blog_category_id')
            ->pluck('aggregate', 'blog_category_id');

        $categories = BlogCategory::query()->orderBy('sort_order')->orderBy('id')->get()
            ->filter(fn (BlogCategory $c) => filled($c->tr('name', $locale)) && filled($c->tr('slug', $locale)))
            ->map(fn (BlogCategory $c) => [
                'id' => $c->id,
                'slug' => $c->tr('slug', $locale),
                'name' => $c->tr('name', $locale),
                'count' => (int) ($counts[$c->id] ?? 0),
            ])->values();

        return PublicResponse::json(['data' => $categories], $preview);
    }

    public function show(Request $request, string $slug)
    {
        $locale = $this->locale($request);
        $preview = $this->preview($request);

        $post = $this->visible($locale, $preview)->whereSlug($slug, $locale)->with(['category', 'author'])->firstOrFail();

        $resource = new PostDetailResource($post);
        $resource->related = $this->visible($locale, $preview)->whereKeyNot($post->id)
            ->when($post->blog_category_id, fn ($q) => $q->orderByRaw('blog_category_id = ? desc', [$post->blog_category_id]))
            ->with(['category', 'author'])->orderByDesc('published_at')->limit(3)->get()->all();

        return PublicResponse::json(['data' => $resource->resolve($request)], $preview);
    }

    private function visible(string $locale, bool $preview)
    {
        return $preview ? BlogPost::query() : BlogPost::query()->visibleIn($locale);
    }
}
