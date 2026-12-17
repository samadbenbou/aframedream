<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Cms\PageSectionCmsResource;
use App\Models\PageSection;
use App\Support\Cms\CmsCache;
use App\Support\Locales;
use Illuminate\Http\Request;

class PageSectionController extends Controller
{
    /** GET /admin/pages — pages defined in config/cms.php with their section keys. */
    public function pages()
    {
        $counts = PageSection::query()->selectRaw('page, count(*) as aggregate')->groupBy('page')->pluck('aggregate', 'page');
        $pages = collect(config('cms.pages'))->map(fn ($keys, $page) => [
            'page' => $page,
            'sections' => $keys,
            'count' => (int) ($counts[$page] ?? 0),
        ])->values();

        return response()->json(['data' => $pages]);
    }

    /** GET /admin/pages/{page} — all sections (active or not). Missing configured sections are created inactive. */
    public function index(string $page)
    {
        $keys = config('cms.pages.'.$page);
        abort_unless(is_array($keys), 404, 'Unknown page.');

        $existing = PageSection::query()->where('page', $page)->pluck('key')->all();
        foreach ($keys as $i => $key) {
            if (! in_array($key, $existing, true)) {
                PageSection::create([
                    'page' => $page, 'key' => $key, 'content' => [], 'data' => [], 'sort_order' => ($i + 1) * 10,
                    'is_active' => false, 'published_locales' => [],
                ]);
            }
        }

        $sections = PageSection::query()->where('page', $page)->orderBy('sort_order')->orderBy('id')->get();

        return PageSectionCmsResource::collection($sections);
    }

    public function update(Request $request, PageSection $pageSection)
    {
        $rules = [
            'content' => ['sometimes', 'array'],
            'data' => ['sometimes', 'nullable', 'array'],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
            'published_locales' => ['sometimes', 'array'],
            'published_locales.*' => ['string', 'in:'.implode(',', Locales::ALL)],
        ];
        foreach (Locales::ALL as $l) {
            $rules["content.$l"] = ['nullable', 'array'];
            $rules["content.$l.*"] = ['nullable'];
        }
        $data = $request->validate($rules);

        if (array_key_exists('content', $data)) {
            $content = [];
            foreach (Locales::ALL as $l) {
                if (isset($data['content'][$l]) && is_array($data['content'][$l])) {
                    $content[$l] = $this->cleanContent($data['content'][$l]);
                } elseif (isset($pageSection->content[$l]) && ! array_key_exists($l, $data['content'])) {
                    $content[$l] = $pageSection->content[$l]; // untouched language
                }
            }
            $data['content'] = $content;
        }
        if (array_key_exists('published_locales', $data)) {
            $data['published_locales'] = array_values(array_unique($data['published_locales']));
        }

        $pageSection->update($data);
        CmsCache::bump();

        return new PageSectionCmsResource($pageSection->fresh());
    }

    /** Strings are trimmed and capped; nested lists allowed (items); no HTML is interpreted by the frontend. */
    private function cleanContent(array $content, int $depth = 0): array
    {
        $out = [];
        foreach ($content as $key => $value) {
            if (! is_string($key) && ! is_int($key)) {
                continue;
            }
            if (is_string($value)) {
                $value = mb_substr(trim($value), 0, 60000);
                $out[$key] = $value === '' ? null : $value;
            } elseif (is_array($value) && $depth < 3) {
                $out[$key] = $this->cleanContent($value, $depth + 1);
            } elseif (is_scalar($value) || $value === null) {
                $out[$key] = $value;
            }
        }

        return $out;
    }
}
