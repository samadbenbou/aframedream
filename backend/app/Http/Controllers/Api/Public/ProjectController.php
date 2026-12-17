<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Resources\Public\ProjectDetailResource;
use App\Http\Resources\Public\ProjectSummaryResource;
use App\Models\Project;
use App\Models\Service;
use App\Support\Cms\PublicResponse;
use Illuminate\Http\Request;

class ProjectController extends PublicController
{
    public function index(Request $request)
    {
        $locale = $this->locale($request);
        $preview = $this->preview($request);

        $serviceId = null;
        if ($request->filled('service')) {
            $value = (string) $request->query('service');
            $serviceId = ctype_digit($value) ? (int) $value : Service::query()->whereSlug($value, $locale)->value('id');
            if (! $serviceId) {
                return PublicResponse::json(['data' => []], $preview);
            }
        }

        $projects = Project::query()
            ->when(! $preview, fn ($q) => $q->publishedIn($locale))
            ->when($serviceId, fn ($q) => $q->where('service_id', $serviceId))
            ->when($request->boolean('featured'), fn ($q) => $q->where('is_featured', true))
            ->with('service')
            ->orderBy('sort_order')->orderByDesc('year')->orderByDesc('id')
            ->get();

        return PublicResponse::json(['data' => ProjectSummaryResource::collection($projects)->resolve($request)], $preview);
    }

    public function show(Request $request, string $slug)
    {
        $locale = $this->locale($request);
        $preview = $this->preview($request);

        $project = Project::query()->whereSlug($slug, $locale)
            ->when(! $preview, fn ($q) => $q->publishedIn($locale))
            ->with('service')->firstOrFail();

        $resource = new ProjectDetailResource($project);
        $resource->related = Project::query()->whereKeyNot($project->id)
            ->when(! $preview, fn ($q) => $q->publishedIn($locale))
            ->when($project->service_id, fn ($q) => $q->orderByRaw('service_id = ? desc', [$project->service_id]))
            ->with('service')->orderBy('sort_order')->limit(3)->get()->all();

        return PublicResponse::json(['data' => $resource->resolve($request)], $preview);
    }
}
