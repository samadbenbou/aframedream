<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Models\BlogPost;
use App\Models\Project;
use App\Models\Service;
use App\Support\Cms\CmsCache;
use App\Support\Locales;

class SitemapController extends Controller
{
    private const STATIC_PAGES = ['home' => '1.0', 'services' => '0.9', 'investment' => '0.9', 'about' => '0.7', 'projects' => '0.7', 'blog' => '0.6', 'contact' => '0.7', 'quote' => '0.5', 'booking' => '0.5', 'guide' => '0.5', 'support' => '0.4', 'privacy' => '0.2'];

    public function sitemap()
    {
        $xml = CmsCache::remember('sitemap.xml', fn () => $this->build(), 3600);

        return response($xml, 200, ['Content-Type' => 'application/xml; charset=UTF-8', 'Cache-Control' => 'public, max-age=3600']);
    }

    public function robots()
    {
        $base = rtrim((string) config('site.frontend_url', config('app.url')), '/');
        $body = app()->isProduction()
            ? "User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: {$base}/sitemap.xml\n"
            : "User-agent: *\nDisallow: /\n";

        return response($body, 200, ['Content-Type' => 'text/plain; charset=UTF-8']);
    }

    /** The sitemap XML; $base overrides the public address (used by content:snapshot). */
    public function build(?string $base = null): string
    {
        $base = rtrim($base ?? (string) config('site.frontend_url', config('app.url')), '/');
        $routes = config('site.routes');
        $url = function (string $l, string $page, ?string $slug = null) use ($base, $routes) {
            $parts = array_filter([$l, $routes[$page][$l] ?? '', $slug], fn ($p) => $p !== null && $p !== '');

            return $base.'/'.implode('/', $parts);
        };

        $entries = [];
        foreach (self::STATIC_PAGES as $page => $priority) {
            $alts = [];
            foreach (Locales::ALL as $l) {
                $alts[$l] = $url($l, $page);
            }
            foreach ($alts as $l => $loc) {
                $entries[] = ['loc' => $loc, 'alternates' => $alts, 'priority' => $priority, 'lastmod' => null];
            }
        }

        $add = function ($items, string $page, string $priority, callable $visible) use (&$entries, $url) {
            foreach ($items as $item) {
                $alts = [];
                foreach (Locales::ALL as $l) {
                    if (! empty($item->slug[$l]) && $visible($item, $l)) {
                        $alts[$l] = $url($l, $page, $item->slug[$l]);
                    }
                }
                foreach ($alts as $loc) {
                    $entries[] = ['loc' => $loc, 'alternates' => $alts, 'priority' => $priority, 'lastmod' => $item->updated_at?->toAtomString()];
                }
            }
        };

        $add(Service::query()->where('status', 'published')->get(), 'services', '0.8', fn ($m, $l) => $m->isPublishedIn($l));
        $add(Project::query()->where('status', 'published')->get(), 'projects', '0.6', fn ($m, $l) => $m->isPublishedIn($l));
        $add(
            BlogPost::query()->where('status', 'published')->where(fn ($q) => $q->whereNull('published_at')->orWhere('published_at', '<=', now()))->get(),
            'blog', '0.5', fn ($m, $l) => $m->isPublishedIn($l)
        );

        $e = fn ($v) => htmlspecialchars((string) $v, ENT_XML1 | ENT_QUOTES, 'UTF-8');
        $out = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">'];
        foreach ($entries as $entry) {
            $out[] = '  <url>';
            $out[] = '    <loc>'.$e($entry['loc']).'</loc>';
            foreach ($entry['alternates'] as $l => $href) {
                $out[] = '    <xhtml:link rel="alternate" hreflang="'.$l.'" href="'.$e($href).'"/>';
            }
            if (isset($entry['alternates']['fr'])) {
                $out[] = '    <xhtml:link rel="alternate" hreflang="x-default" href="'.$e($entry['alternates']['fr']).'"/>';
            }
            if ($entry['lastmod']) {
                $out[] = '    <lastmod>'.$e($entry['lastmod']).'</lastmod>';
            }
            $out[] = '    <priority>'.$entry['priority'].'</priority>';
            $out[] = '  </url>';
        }
        $out[] = '</urlset>';

        return implode("\n", $out)."\n";
    }
}
