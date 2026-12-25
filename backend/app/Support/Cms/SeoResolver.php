<?php

namespace App\Support\Cms;

use App\Models\BlogPost;
use App\Models\PageSection;
use App\Models\Project;
use App\Models\Service;
use App\Models\Setting;
use App\Support\Locales;

/**
 * Resolves SEO metadata for a public URL path such as "/es/servicios/construccion-en-madera".
 * Used by the SPA controller (server-rendered <head>) and kept in sync with frontend PAGE_SEGMENTS (config/site.php routes).
 */
final class SeoResolver
{
    /**
     * @return array{status:int, locale:string, page:?string, title:string, description:string, image:?string,
     *               canonical:string, alternates:array<string,string>, noindex:bool, type:string, jsonld:?array}
     */
    public static function resolve(string $path): array
    {
        $path = '/'.trim($path, '/');
        $segments = array_values(array_filter(explode('/', $path), fn ($s) => $s !== ''));
        $base = rtrim((string) config('site.frontend_url', config('app.url')), '/');
        $siteName = (string) Setting::get('company.name', config('site.name'));

        $locale = $segments[0] ?? null;
        $result = [
            'status' => 200, 'locale' => Locales::DEFAULT, 'page' => null,
            'title' => $siteName, 'description' => '', 'image' => ImageUrl::make(Setting::get('seo.og_image')),
            'canonical' => $base.$path, 'alternates' => [], 'noindex' => false, 'type' => 'website', 'jsonld' => null,
        ];

        if (($segments[0] ?? null) === 'admin') {
            $result['title'] = 'Administration — '.$siteName;
            $result['noindex'] = true;

            return $result;
        }
        if (! Locales::isValid($locale)) {
            $result['noindex'] = true;
            $result['status'] = $path === '/' ? 200 : 404;

            return $result;
        }

        $result['locale'] = $locale;
        $defaultTitle = (string) Setting::get('seo.default_title', $siteName, $locale);
        $defaultDescription = (string) Setting::get('seo.default_description', '', $locale);
        $result['title'] = $defaultTitle;
        $result['description'] = $defaultDescription;

        $routes = config('site.routes');
        $segment = $segments[1] ?? '';
        $slug = $segments[2] ?? null;
        $page = null;
        foreach ($routes as $key => $map) {
            if (($map[$locale] ?? null) === $segment) {
                $page = $key;
                break;
            }
        }
        if (in_array($page, ['support', 'card', 'signature'], true) && $slug !== null && count($segments) === 3) {
            // A ticket, a contract or a business card: the address is a secret, so nothing here repeats it.
            $result['noindex'] = true;
            $result['canonical'] = $base.'/'.$locale.($page === 'support' ? '/'.$segment : '');

            return $result;
        }
        if ($page === null || in_array($page, ['card', 'signature'], true) || count($segments) > 3 || ($slug !== null && ! in_array($page, ['services', 'projects', 'blog'], true))) {
            $result['status'] = 404;
            $result['noindex'] = true;
            $result['title'] = '404 — '.$siteName;

            return $result;
        }
        $result['page'] = $page;

        $pathFor = function (string $l, string $pageKey, ?string $s = null) use ($routes, $base) {
            $parts = array_filter([$l, $routes[$pageKey][$l] ?? '', $s], fn ($p) => $p !== null && $p !== '');

            return $base.'/'.implode('/', $parts);
        };

        if ($slug === null) {
            // Static page: title/description from the page hero section
            $section = PageSection::query()->where('page', $page === 'quote' ? 'quote' : $page)->where('key', $page === 'privacy' ? 'content' : 'hero')->first();
            $content = $section?->tr('content', $locale) ?? [];
            if ($page !== 'home') {
                $title = $content['seo_title'] ?? $content['title'] ?? null;
                if ($title) {
                    $result['title'] = $title.' — '.$siteName;
                }
            }
            $desc = $content['seo_description'] ?? $content['subtitle'] ?? null;
            if ($desc) {
                $result['description'] = $desc;
            }
            if (! empty($section?->data['image'])) {
                $result['image'] = ImageUrl::make($section->data['image']);
            }
            foreach (Locales::ALL as $l) {
                $result['alternates'][$l] = $pathFor($l, $page);
            }
            $result['canonical'] = $pathFor($locale, $page);
            if ($page === 'home') {
                $result['jsonld'] = self::organization($base, $locale);
            }
            if (in_array($page, ['guide', 'quote'], true)) {
                // Form-only utility pages: indexable but not prioritized
            }

            return $result;
        }

        $model = match ($page) {
            'services' => Service::query()->whereSlug($slug, $locale)->publishedIn($locale)->first(),
            'projects' => Project::query()->whereSlug($slug, $locale)->publishedIn($locale)->first(),
            'blog' => BlogPost::query()->whereSlug($slug, $locale)->visibleIn($locale)->first(),
        };
        if (! $model) {
            $result['status'] = 404;
            $result['noindex'] = true;
            $result['title'] = '404 — '.$siteName;

            return $result;
        }

        $title = $model->tr('seo_title', $locale) ?: $model->tr('title', $locale);
        $result['title'] = $title.' — '.$siteName;
        $result['description'] = (string) ($model->tr('seo_description', $locale)
            ?: ($page === 'projects' ? $model->tr('summary', $locale) : $model->tr('excerpt', $locale)) ?: $defaultDescription);
        $image = $page === 'services' ? $model->hero_image : $model->cover_image;
        if ($image) {
            $result['image'] = ImageUrl::make($image);
        }
        foreach (Locales::ALL as $l) {
            $s = $model->slug[$l] ?? null;
            $visible = $page === 'blog'
                ? ($model->isPublishedIn($l) && (! $model->published_at || $model->published_at->isPast()))
                : $model->isPublishedIn($l);
            if ($s && $visible) {
                $result['alternates'][$l] = $pathFor($l, $page, $s);
            }
        }
        $result['canonical'] = $pathFor($locale, $page, $slug);
        if ($page === 'blog') {
            $result['type'] = 'article';
            $result['jsonld'] = [
                '@context' => 'https://schema.org', '@type' => 'Article', 'headline' => $model->tr('title', $locale),
                'datePublished' => $model->published_at?->toIso8601String(), 'inLanguage' => $locale,
                'publisher' => ['@type' => 'Organization', 'name' => $siteName], 'mainEntityOfPage' => $result['canonical'],
            ];
        } elseif ($page === 'services') {
            $result['jsonld'] = [
                '@context' => 'https://schema.org', '@type' => 'Service', 'name' => $model->tr('title', $locale),
                'description' => $result['description'], 'areaServed' => 'MA',
                'provider' => ['@type' => 'LocalBusiness', 'name' => $siteName, 'url' => $base.'/'.$locale],
            ];
        }

        return $result;
    }

    public static function organization(string $base, string $locale): array
    {
        $same = array_values(array_filter([
            Setting::get('social.instagram'), Setting::get('social.youtube'), Setting::get('social.facebook'), Setting::get('social.tiktok'),
        ]));

        return [
            '@context' => 'https://schema.org',
            '@type' => 'LocalBusiness',
            'name' => Setting::get('company.name', config('site.name')),
            'url' => $base.'/'.$locale,
            'email' => Setting::get('contact.email', 'contact@aframedream.ma'),
            'telephone' => Setting::get('contact.phone', '+212604537295'),
            'logo' => $base.'/brand/logo-stacked.png',
            'address' => [
                '@type' => 'PostalAddress', 'streetAddress' => 'Gueliz', 'addressLocality' => 'Marrakech',
                'postalCode' => '40000', 'addressCountry' => 'MA',
            ],
            'sameAs' => $same,
        ];
    }
}
