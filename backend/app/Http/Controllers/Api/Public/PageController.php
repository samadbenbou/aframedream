<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Resources\Public\CollectionItemResource;
use App\Http\Resources\Public\FaqResource;
use App\Http\Resources\Public\GalleryItemResource;
use App\Http\Resources\Public\PostSummaryResource;
use App\Http\Resources\Public\ProjectSummaryResource;
use App\Http\Resources\Public\ServiceSummaryResource;
use App\Models\BlogPost;
use App\Models\CollectionItem;
use App\Models\Faq;
use App\Models\GalleryItem;
use App\Models\PageSection;
use App\Models\Project;
use App\Models\Service;
use App\Support\Cms\CmsCache;
use App\Support\Cms\ImageUrl;
use App\Support\Cms\PublicResponse;
use Illuminate\Http\Request;

class PageController extends PublicController
{
    /** Collections embedded in each page payload. */
    private const PAGE_COLLECTIONS = [
        'home' => ['why_choose', 'approach_steps', 'stats', 'testimonials'],
        'about' => ['team_members', 'why_choose', 'stats', 'approach_steps'],
        'investment' => ['investment_facts', 'estate_views', 'build_stages', 'project_land', 'investor_abroad', 'project_highlights', 'location_highlights', 'market_indicators', 'market_series', 'investment_features', 'investment_steps', 'team_members'],
        'services' => ['approach_steps'],
        'contact' => [],
    ];

    public function show(Request $request, string $page)
    {
        abort_unless(array_key_exists($page, config('cms.pages', [])), 404);
        $locale = $this->locale($request);
        $preview = $this->preview($request);

        $build = fn () => $this->payload($request, $page, $locale, $preview);
        $payload = $preview ? $build() : CmsCache::remember("page:$page:$locale", $build);

        return PublicResponse::json(['data' => $payload], $preview);
    }

    private function payload(Request $request, string $page, string $locale, bool $preview): array
    {
        $sections = PageSection::query()->where('page', $page)
            ->when(! $preview, fn ($q) => $q->publishedIn($locale), fn ($q) => $q->where('is_active', true))
            ->orderBy('sort_order')->orderBy('id')->get();

        $out = [];
        foreach ($sections as $section) {
            $content = $section->tr('content', $locale, $preview);
            if (! is_array($content)) {
                $content = [];
            }
            $out[$section->key] = [
                'key' => $section->key,
                'content' => (object) $content,
                'data' => (object) ImageUrl::resolveData($section->data ?? []),
            ];
        }

        $collections = [];
        foreach (self::PAGE_COLLECTIONS[$page] ?? [] as $group) {
            $collections[$group] = $this->collection($request, $group, $locale, $preview);
        }

        $hero = $out['hero']['content'] ?? $out['content']['content'] ?? (object) []; // the privacy page has no hero
        $heroData = $out['hero']['data'] ?? (object) [];

        return [
            'page' => $page,
            'sections' => (object) $out,
            'order' => array_keys($out),
            'collections' => (object) $collections,
            'data' => (object) $this->extra($request, $page, $locale, $preview),
            'seo' => [
                'title' => $hero->seo_title ?? $hero->title ?? null,
                'description' => $hero->seo_description ?? $hero->subtitle ?? null,
                'image' => $heroData->image ?? null,
            ],
        ];
    }

    private function collection(Request $request, string $group, string $locale, bool $preview): array
    {
        $items = CollectionItem::query()->where('group', $group)->where('is_active', true)
            ->orderBy('sort_order')->orderBy('id')->get()
            // Only items translated in this language (independent publishing per language)
            ->filter(fn (CollectionItem $i) => $preview || filled($i->tr('title', $locale)) || (empty($i->title) && filled($i->data)));

        return CollectionItemResource::collection($items->values())->resolve($request);
    }

    /** Related dynamic content for some pages (featured services, projects, latest posts, FAQs, gallery). */
    private function extra(Request $request, string $page, string $locale, bool $preview): array
    {
        $published = fn ($q) => $preview ? $q : $q->publishedIn($locale);

        return match ($page) {
            'home' => [
                'featured_services' => ServiceSummaryResource::collection(
                    $published(Service::query())->where('is_featured', true)->orderBy('sort_order')->orderBy('id')->get()
                )->resolve($request),
                'featured_projects' => ProjectSummaryResource::collection(
                    $published(Project::query())->with('service')->where('is_featured', true)->orderBy('sort_order')->orderByDesc('id')->limit(6)->get()
                )->resolve($request),
                'latest_posts' => PostSummaryResource::collection(
                    ($preview ? BlogPost::query() : BlogPost::query()->visibleIn($locale))
                        ->with(['category', 'author'])->orderByDesc('published_at')->orderByDesc('id')->limit(3)->get()
                )->resolve($request),
                'faqs' => FaqResource::collection(
                    $published(Faq::query())->where('context', 'general')->orderBy('sort_order')->orderBy('id')->limit(8)->get()
                )->resolve($request),
                'gallery' => GalleryItemResource::collection(
                    GalleryItem::query()->where('collection', 'home')->where('is_active', true)->orderBy('sort_order')->orderBy('id')->limit(12)->get()
                )->resolve($request),
            ],
            'investment' => [
                'faqs' => FaqResource::collection(
                    $published(Faq::query())->where('context', 'investment')->orderBy('sort_order')->orderBy('id')->get()
                )->resolve($request),
                'gallery' => GalleryItemResource::collection(
                    GalleryItem::query()->where('collection', 'investment')->where('is_active', true)->orderBy('sort_order')->orderBy('id')->get()
                )->resolve($request),
                'project' => ($p = $published(Project::query())->with('service')->orderBy('sort_order')->orderBy('id')->first())
                    ? (new ProjectSummaryResource($p))->resolve($request) : null,
            ],
            'about' => [
                'gallery' => GalleryItemResource::collection(
                    GalleryItem::query()->where('collection', 'about')->where('is_active', true)->orderBy('sort_order')->orderBy('id')->get()
                )->resolve($request),
            ],
            'services' => [
                'services' => ServiceSummaryResource::collection(
                    $published(Service::query())->orderBy('sort_order')->orderBy('id')->get()
                )->resolve($request),
            ],
            'contact', 'quote' => [
                'services' => ServiceSummaryResource::collection(
                    $published(Service::query())->orderBy('sort_order')->orderBy('id')->get()
                )->resolve($request),
            ],
            default => [],
        };
    }
}
