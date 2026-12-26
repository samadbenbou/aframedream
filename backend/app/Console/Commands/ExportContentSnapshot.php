<?php

namespace App\Console\Commands;

use App\Http\Controllers\Web\SitemapController;
use App\Http\Controllers\Web\SpaController;
use App\Models\Faq;
use App\Models\GalleryItem;
use App\Support\Cms\CmsCache;
use App\Support\Cms\SeoResolver;
use App\Support\Locales;
use Illuminate\Console\Command;
use Illuminate\Contracts\Http\Kernel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;

/**
 * Writes the public API responses to static JSON files (one per language) with the images they use. The website shows
 * them when the API cannot be reached (frontend/src/site/snapshot.ts), so pages are never empty.
 */
class ExportContentSnapshot extends Command
{
    protected $signature = 'content:snapshot {--path= : Output directory (default: ../frontend/public)}';

    protected $description = 'Export the published website content to static files used when the API is unreachable';

    /** @var array<string, true> */
    private array $media = [];

    public function handle(Kernel $kernel): int
    {
        $target = rtrim($this->option('path') ?: base_path('../frontend/public'), '/');
        CmsCache::bump(); // never export stale cached responses

        File::ensureDirectoryExists("$target/content");
        $pages = [];
        foreach (Locales::ALL as $locale) {
            $snapshot = [];
            foreach ($this->endpoints($kernel, $locale) as $endpoint) {
                $snapshot[$endpoint] = $this->fetch($kernel, $endpoint, $locale);
            }
            // No server, no live chat
            $snapshot['site']['data']['offline'] = true;
            $snapshot['site']['data']['realtime'] = ['enabled' => false, 'key' => null, 'host' => null, 'port' => null, 'scheme' => null];

            $pages = [...$pages, ...$this->staticPages($snapshot, $locale)];

            File::put("$target/content/$locale.json", json_encode($this->localizeMedia($snapshot), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR)."\n");
        }

        foreach (array_keys($this->media) as $path) {
            File::ensureDirectoryExists(dirname("$target/$path"));
            File::put("$target/$path", Storage::disk('public')->get($path) ?? throw new RuntimeException("Missing media file: $path"));
        }

        // Search engines need these on the static host too; with Laravel in front, SitemapController answers instead.
        $base = rtrim((string) config('site.static_url'), '/');
        File::put("$target/sitemap.xml", app(SitemapController::class)->build($base));
        File::put("$target/robots.txt", "User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: $base/sitemap.xml\n");

        // Read by frontend/scripts/static-pages.mjs, which writes one HTML file per page when the site is built.
        File::put("$target/../static-pages.json", json_encode($pages, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR)."\n");

        $this->info(count(Locales::ALL).' languages and '.count($this->media)." images exported to $target.");

        return self::SUCCESS;
    }

    /**
     * Title, description, SEO tags and text of every public page, for search engines and assistants that read the HTML
     * without running the website's code.
     *
     * @return list<array{path: string, locale: string, dir: string, head: string, body: string}>
     */
    private function staticPages(array $snapshot, string $locale): array
    {
        $base = rtrim((string) config('site.static_url'), '/');
        config(['site.frontend_url' => $base]);
        $routes = array_map(fn ($segments) => $segments[$locale], config('site.routes'));
        $path = fn (string $page, ?string $slug = null) => '/'.implode('/', array_filter([$locale, $routes[$page], $slug]));
        $link = fn (string $page, array $item) => "- [{$item['title']}]({$path($page, $item['slug'])}): ".($item['excerpt'] ?? $item['summary'] ?? '');

        $texts = [];
        foreach (array_diff(array_keys($routes), ['support', 'card', 'signature']) as $page) {
            $texts[$path($page)] = $this->sectionsText($snapshot["pages/$page"]['data']['sections'] ?? []);
        }
        // The investment page shows its figures, stages, advice, steps and questions from collections
        $investment = $snapshot['pages/investment']['data'];
        foreach (['investment_facts', 'build_stages', 'project_land', 'investor_abroad', 'investment_steps'] as $group) {
            $texts[$path('investment')] .= "\n\n".implode("\n", array_map(fn ($item) => "- {$item['title']}: {$item['body']}", $investment['collections'][$group] ?? []));
        }
        foreach ($investment['data']['faqs'] ?? [] as $faq) {
            $texts[$path('investment')] .= "\n\n### {$faq['question']}\n\n{$faq['answer']}";
        }
        foreach (['services', 'projects', 'blog'] as $type) {
            $texts[$path($type)] .= "\n\n".implode("\n", array_map(fn ($item) => $link($type, $item), $snapshot[$type]['data']));
            foreach ($snapshot[$type]['data'] as $item) {
                $detail = $snapshot["$type/{$item['slug']}"]['data'];
                $texts[$path($type, $item['slug'])] = "# {$detail['title']}\n\n".($detail['excerpt'] ?? $detail['summary'] ?? '')."\n\n".($detail['body'] ?? '');
            }
        }

        $pages = [];
        foreach ($texts as $address => $markdown) {
            $seo = SeoResolver::resolve($address);
            if ($seo['status'] !== 200 || $seo['noindex']) {
                continue;
            }
            $seo['image'] = $seo['image'] ? preg_replace('#^https?://[^/]+/storage/(media/.+)$#', "$base/$1", $seo['image']) : null;
            $pages[] = [
                'path' => $address,
                'locale' => $locale,
                'dir' => Locales::isRtl($locale) ? 'rtl' : 'ltr',
                'head' => SpaController::head($seo),
                'body' => trim(Str::markdown($markdown, ['html_input' => 'strip', 'allow_unsafe_links' => false])),
            ];
        }

        return $pages;
    }

    /** The texts of a page built from sections, as Markdown: the first title is the page's main heading. */
    private function sectionsText(array $sections): string
    {
        $out = [];
        foreach ($sections as $section) {
            $content = $section['content'] ?? [];
            if (! empty($content['title'])) {
                $out[] = ($out ? '## ' : '# ').$content['title'];
            }
            foreach (['subtitle', 'body'] as $field) {
                if (! empty($content[$field]) && is_string($content[$field])) {
                    $out[] = $content[$field];
                }
            }
            foreach ($content['items'] ?? [] as $item) {
                $out[] = '**'.($item['title'] ?? '').'** '.($item['text'] ?? '');
            }
        }

        return implode("\n\n", $out);
    }

    /** @return list<string> */
    private function endpoints(Kernel $kernel, string $locale): array
    {
        $list = ['site', 'services', 'projects', 'projects?featured=1', 'blog', 'blog/categories'];
        foreach (array_keys(config('cms.pages')) as $page) {
            $list[] = "pages/$page";
        }
        foreach (array_diff(Faq::CONTEXTS, ['service']) as $context) {
            $list[] = "faqs?context=$context";
        }
        foreach (GalleryItem::query()->distinct()->orderBy('collection')->pluck('collection') as $collection) {
            $list[] = "gallery?collection=$collection";
        }
        foreach (['services', 'projects', 'blog'] as $type) {
            foreach ($this->fetch($kernel, $type, $locale)['data'] as $item) {
                $list[] = "$type/{$item['slug']}";
            }
        }

        return $list;
    }

    private function fetch(Kernel $kernel, string $endpoint, string $locale): array
    {
        $query = ['locale' => $locale] + ($endpoint === 'blog' ? ['per_page' => 50] : []);
        $request = Request::create("/api/v1/$endpoint", 'GET', $query, [], [], ['HTTP_ACCEPT' => 'application/json']);
        $response = $kernel->handle($request);
        if ($response->getStatusCode() !== 200) {
            throw new RuntimeException("GET $endpoint ($locale) answered {$response->getStatusCode()}");
        }

        return json_decode($response->getContent(), true, flags: JSON_THROW_ON_ERROR);
    }

    /** Point media-library URLs to the exported copies and remember which files to copy. */
    private function localizeMedia(array $data): array
    {
        array_walk_recursive($data, function (&$value) {
            if (is_string($value) && preg_match('#^https?://[^/]+/storage/(media/.+)$#', $value, $m)) {
                $this->media[$m[1]] = true;
                $value = '/'.$m[1];
            }
        });

        return $data;
    }
}
