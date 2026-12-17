<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Resources\Public\ServiceDetailResource;
use App\Http\Resources\Public\ServiceSummaryResource;
use App\Models\Project;
use App\Models\Service;
use App\Support\Cms\CmsCache;
use App\Support\Cms\PublicResponse;
use Illuminate\Http\Request;

class ServiceController extends PublicController
{
    public function index(Request $request)
    {
        $locale = $this->locale($request);
        $preview = $this->preview($request);
        $build = fn () => ServiceSummaryResource::collection(
            Service::query()->when(! $preview, fn ($q) => $q->publishedIn($locale))
                ->when($request->boolean('featured'), fn ($q) => $q->where('is_featured', true))
                ->orderBy('sort_order')->orderBy('id')->get()
        )->resolve($request);
        $data = $preview ? $build() : CmsCache::remember("services:$locale:".(int) $request->boolean('featured'), $build);

        return PublicResponse::json(['data' => $data], $preview);
    }

    public function show(Request $request, string $slug)
    {
        $locale = $this->locale($request);
        $preview = $this->preview($request);

        $build = function () use ($request, $slug, $locale, $preview) {
            $service = Service::query()->whereSlug($slug, $locale)
                ->when(! $preview, fn ($q) => $q->publishedIn($locale))
                ->with(['faqs' => fn ($q) => $q->where('context', 'service')->when(! $preview, fn ($q) => $q->publishedIn($locale))])
                ->first();
            if (! $service) {
                return null;
            }

            $resource = new ServiceDetailResource($service);
            $resource->relatedProjects = Project::query()->where('service_id', $service->id)
                ->when(! $preview, fn ($q) => $q->publishedIn($locale))
                ->with('service')->orderBy('sort_order')->orderByDesc('id')->limit(6)->get()->all();
            $resource->relatedServices = Service::query()->whereKeyNot($service->id)
                ->when(! $preview, fn ($q) => $q->publishedIn($locale))
                ->orderBy('sort_order')->orderBy('id')->limit(4)->get()->all();

            return $resource->resolve($request);
        };

        $data = $preview ? $build() : CmsCache::remember("service:$locale:".md5($slug), $build);
        abort_if($data === null, 404);

        return PublicResponse::json(['data' => $data], $preview);
    }
}
