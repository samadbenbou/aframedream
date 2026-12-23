<?php

namespace App\Console\Commands;

use App\Http\Controllers\Web\SitemapController;
use App\Models\Faq;
use App\Models\GalleryItem;
use App\Support\Cms\CmsCache;
use App\Support\Locales;
use Illuminate\Console\Command;
use Illuminate\Contracts\Http\Kernel;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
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
        foreach (Locales::ALL as $locale) {
            $snapshot = [];
            foreach ($this->endpoints($kernel, $locale) as $endpoint) {
                $snapshot[$endpoint] = $this->fetch($kernel, $endpoint, $locale);
            }
            // No server, no live chat
            $snapshot['site']['data']['offline'] = true;
            $snapshot['site']['data']['realtime'] = ['enabled' => false, 'key' => null, 'host' => null, 'port' => null, 'scheme' => null];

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

        $this->info(count(Locales::ALL).' languages and '.count($this->media)." images exported to $target.");

        return self::SUCCESS;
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
