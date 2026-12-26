<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use App\Support\Cms\CmsCache;
use App\Support\Cms\SeoResolver;
use App\Support\Locales;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

/**
 * Serves the built React SPA (frontend/dist/index.html) for every public URL, with a server-rendered <head>:
 * title, description, canonical, hreflang alternates, Open Graph / Twitter tags, JSON-LD and <html lang dir>.
 */
class SpaController extends Controller
{
    public function __invoke(Request $request)
    {
        $path = '/'.ltrim($request->path(), '/');

        // Unprefixed URLs → localized URL using the visitor's language
        if ($redirect = $this->redirectTarget($request, $path)) {
            return redirect($redirect, 302)->header('Vary', 'Accept-Language');
        }

        $index = $this->indexHtml();
        if ($index === null) {
            return response(
                '<!doctype html><meta charset="utf-8"><title>A-FRAME DREAM</title><p>The website build is not installed. '
                .'Run <code>npm run build</code> in <code>frontend/</code> and set <code>SPA_INDEX_PATH</code>.</p>',
                503, ['Content-Type' => 'text/html; charset=UTF-8', 'Retry-After' => '60']
            );
        }

        $seo = CmsCache::remember('seo:'.md5($path), fn () => SeoResolver::resolve($path), 600);
        $html = $this->inject($index, $seo);

        return response($html, $seo['status'])
            ->header('Content-Type', 'text/html; charset=UTF-8')
            ->header('Cache-Control', 'no-cache')
            ->header('Content-Language', $seo['locale'])
            ->header('X-Content-Type-Options', 'nosniff')
            ->header('Referrer-Policy', 'strict-origin-when-cross-origin');
    }

    private function redirectTarget(Request $request, string $path): ?string
    {
        $shortcuts = ['/' => 'home', '/investment' => 'investment', '/invest' => 'investment', '/contact' => 'contact',
            '/services' => 'services', '/projects' => 'projects', '/about' => 'about', '/blog' => 'blog'];
        if (! isset($shortcuts[$path])) {
            return null;
        }
        $locale = $request->getPreferredLanguage(Locales::ALL);
        $locale = Locales::isValid($locale) ? $locale : Locales::DEFAULT;
        $segment = config('site.routes.'.$shortcuts[$path].'.'.$locale, '');
        $query = $request->getQueryString();

        return '/'.trim($locale.'/'.$segment, '/').($query ? '?'.$query : '');
    }

    private function indexHtml(): ?string
    {
        $file = (string) config('site.spa_index_path');
        if ($file !== '' && ! str_starts_with($file, '/')) {
            $file = base_path($file);
        }
        if (! is_file($file)) {
            return null;
        }
        $mtime = filemtime($file);

        return Cache::remember('spa:index:'.md5($file).':'.$mtime, 3600, fn () => file_get_contents($file));
    }

    /** The SEO tags of one page, as HTML (also written into the static pages by content:snapshot). */
    public static function head(array $seo): string
    {
        $e = fn ($v) => htmlspecialchars((string) $v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $locale = $seo['locale'];
        $ogLocales = ['fr' => 'fr_MA', 'ar' => 'ar_MA', 'en' => 'en_GB', 'es' => 'es_ES'];

        $tags = [];
        $tags[] = '<title>'.$e($seo['title']).'</title>';
        if ($seo['description'] !== '') {
            $tags[] = '<meta name="description" content="'.$e($seo['description']).'">';
        }
        $tags[] = '<meta name="robots" content="'.($seo['noindex'] ? 'noindex, nofollow' : 'index, follow, max-image-preview:large').'">';
        if (! $seo['noindex']) {
            $tags[] = '<link rel="canonical" href="'.$e($seo['canonical']).'">';
            foreach ($seo['alternates'] as $l => $href) {
                $tags[] = '<link rel="alternate" hreflang="'.$e($l).'" href="'.$e($href).'">';
            }
            $xDefault = $seo['alternates']['fr'] ?? reset($seo['alternates']) ?: null;
            if ($xDefault) {
                $tags[] = '<link rel="alternate" hreflang="x-default" href="'.$e($xDefault).'">';
            }
        }
        $tags[] = '<meta property="og:site_name" content="A-FRAME DREAM">';
        $tags[] = '<meta property="og:type" content="'.$e($seo['type']).'">';
        $tags[] = '<meta property="og:title" content="'.$e($seo['title']).'">';
        if ($seo['description'] !== '') {
            $tags[] = '<meta property="og:description" content="'.$e($seo['description']).'">';
        }
        $tags[] = '<meta property="og:url" content="'.$e($seo['canonical']).'">';
        $tags[] = '<meta property="og:locale" content="'.$e($ogLocales[$locale] ?? 'fr_MA').'">';
        foreach (array_keys($seo['alternates']) as $l) {
            if ($l !== $locale) {
                $tags[] = '<meta property="og:locale:alternate" content="'.$e($ogLocales[$l]).'">';
            }
        }
        $tags[] = '<meta name="twitter:card" content="'.($seo['image'] ? 'summary_large_image' : 'summary').'">';
        if ($seo['image']) {
            $tags[] = '<meta property="og:image" content="'.$e($seo['image']).'">';
            $tags[] = '<meta name="twitter:image" content="'.$e($seo['image']).'">';
        }
        if (! empty($seo['jsonld'])) {
            $json = json_encode($seo['jsonld'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP);
            $tags[] = '<script type="application/ld+json" data-seo-jsonld="1">'.$json.'</script>';
        }

        return implode("\n    ", $tags);
    }

    public function inject(string $html, array $seo): string
    {
        $e = fn ($v) => htmlspecialchars((string) $v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
        $locale = $seo['locale'];
        $dir = Locales::isRtl($locale) ? 'rtl' : 'ltr';
        $head = self::head($seo);

        // Remove the static defaults from the built index.html
        $html = preg_replace('#<title>.*?</title>#is', '', $html, 1);
        $html = preg_replace('#<meta\s+name="description"[^>]*>#i', '', $html, 1);
        // <html lang dir>
        $html = preg_replace('#<html[^>]*>#i', '<html lang="'.$e($locale).'" dir="'.$dir.'">', $html, 1);

        if (str_contains($html, '<!--app-head-->')) {
            return str_replace('<!--app-head-->', $head, $html);
        }

        return preg_replace('#</head>#i', '    '.$head."\n  </head>", $html, 1);
    }
}
