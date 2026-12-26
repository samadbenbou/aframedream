<?php

namespace Database\Seeders;

use App\Models\BlogPost;
use App\Models\CollectionItem;
use App\Models\GalleryItem;
use App\Models\Media;
use App\Models\PageSection;
use App\Models\Project;
use App\Models\Service;
use App\Models\Setting;
use App\Support\Cms\CmsCache;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

/**
 * Installs the owner's own visuals and the stock photos that illustrate the services (database/seeders/assets/media, manifest in content/media.php):
 * copies them to the public disk, registers them in the media library, and assigns them to image fields that
 * are still empty. Non-destructive and idempotent — an image chosen in the admin is never replaced, and re-running
 * creates nothing twice.
 */
class MediaSeeder extends Seeder
{
    private const SOURCE = __DIR__.'/assets/media';

    private const TARGET = 'media/site';

    public function run(): void
    {
        $manifest = require __DIR__.'/content/media.php';
        $disk = Storage::disk('public');

        $paths = [];
        foreach ($manifest['files'] as $key => $file) {
            $paths[$key] = $this->install($disk, $file);
        }

        $this->sections($manifest['sections'], $paths);
        $this->services($manifest['services'], $paths);
        $this->serviceGalleries($manifest, $paths);
        $this->projects($manifest['projects'], $paths);
        $this->posts($manifest['posts'], $paths);
        $this->gallery($manifest, $paths);
        foreach (array_keys($manifest['collections']) as $group) {
            $this->collection($group);
        }

        if (! Setting::get('seo.og_image') && isset($paths[$manifest['og_image']])) {
            Setting::put('seo.og_image', $paths[$manifest['og_image']], 'seo', false, true);
        }

        CmsCache::bump();
    }

    /** Install the pictures of one collection. Also used by the migration that adds the construction stages to a live site. */
    public function collection(string $group): void
    {
        $manifest = require __DIR__.'/content/media.php';
        $items = CollectionItem::query()->where('group', $group)->orderBy('sort_order')->orderBy('id')->get();
        foreach ($manifest['collections'][$group] as $index => $fileKey) {
            $item = $items->get($index);
            if ($item && empty($item->data['image'])) {
                $path = $this->install(Storage::disk('public'), $manifest['files'][$fileKey]);
                $item->update(['data' => array_merge($item->data ?? [], ['image' => $path])]);
            }
        }
    }

    /** Copy one file to the public disk (once) and register it in the media library. Returns its disk path. */
    private function install($disk, array $file): string
    {
        $source = self::SOURCE.'/'.$file['file'];
        $path = self::TARGET.'/'.$file['file'];

        if (! $disk->exists($path)) {
            $disk->put($path, file_get_contents($source));
        }

        [$width, $height] = getimagesize($source) ?: [null, null];
        Media::query()->firstOrCreate(['disk' => 'public', 'path' => $path], [
            'original_name' => $file['file'],
            'mime' => 'image/webp',
            'size' => filesize($source),
            'width' => $width,
            'height' => $height,
            'alt' => $file['alt'],
            'folder' => $file['folder'],
        ]);

        return $path;
    }

    private function sections(array $map, array $paths): void
    {
        foreach ($map as $page => $sections) {
            foreach ($sections as $key => $fileKey) {
                $section = PageSection::query()->where('page', $page)->where('key', $key)->first();
                if ($section && empty($section->data['image'])) {
                    $section->update(['data' => array_merge($section->data ?? [], ['image' => $paths[$fileKey]])]);
                }
            }
        }
    }

    private function services(array $map, array $paths): void
    {
        $definitions = require __DIR__.'/content/services.php';
        foreach ($map as $serviceKey => $fileKey) {
            $slug = $definitions[$serviceKey]['slug']['en'] ?? null;
            $service = $slug ? Service::query()->whereSlug($slug, 'en')->first() : null;
            if ($service && ! $service->hero_image) {
                $service->update(['hero_image' => $paths[$fileKey]]);
            }
        }
    }

    private function serviceGalleries(array $manifest, array $paths): void
    {
        $definitions = require __DIR__.'/content/services.php';
        foreach ($manifest['service_galleries'] as $serviceKey => $fileKeys) {
            $service = Service::query()->whereSlug($definitions[$serviceKey]['slug']['en'], 'en')->first();
            if (! $service || $service->gallery) {
                continue;
            }
            $service->update(['gallery' => array_map(function (string $fileKey) use ($manifest, $paths) {
                $alt = [];
                foreach ($manifest['files'][$fileKey]['alt'] as $locale => $text) {
                    $alt[$locale] = $manifest['stock_label'][$locale].' — '.$text;
                }

                return ['path' => $paths[$fileKey], 'alt' => $alt];
            }, $fileKeys)]);
        }
    }

    private function projects(array $map, array $paths): void
    {
        $definitions = collect(require __DIR__.'/content/projects.php')->keyBy('key');
        foreach ($map as $projectKey => $fileKey) {
            $slug = $definitions[$projectKey]['slug']['en'] ?? null;
            $project = $slug ? Project::query()->whereSlug($slug, 'en')->first() : null;
            if ($project && ! $project->cover_image) {
                $project->update(['cover_image' => $paths[$fileKey]]);
            }
        }
    }

    /** Cover of one article of content/blog.php, installed on its own (used by migrations that add articles). */
    public function coverPath(string $slug): ?string
    {
        $manifest = require __DIR__.'/content/media.php';
        $key = $manifest['posts'][$slug] ?? null;

        return $key ? $this->install(Storage::disk('public'), $manifest['files'][$key]) : null;
    }

    private function posts(array $map, array $paths): void
    {
        foreach ($map as $slug => $fileKey) {
            $post = BlogPost::query()->whereSlug($slug, 'en')->first();
            if ($post && ! $post->cover_image) {
                $post->update(['cover_image' => $paths[$fileKey]]);
            }
        }
    }

    private function gallery(array $manifest, array $paths): void
    {
        foreach ($manifest['gallery'] as $collection => $fileKeys) {
            if (GalleryItem::query()->where('collection', $collection)->exists()) {
                continue;
            }
            foreach (array_values($fileKeys) as $order => $fileKey) {
                $file = $manifest['files'][$fileKey];
                $caption = [];
                foreach ($file['alt'] as $locale => $alt) {
                    $caption[$locale] = $manifest['concept_label'][$locale].' — '.$alt;
                }
                GalleryItem::create([
                    'collection' => $collection,
                    'category' => $file['category'] ?? null,
                    'type' => 'image',
                    'path' => $paths[$fileKey],
                    'caption' => $caption,
                    'alt' => $file['alt'],
                    'sort_order' => $order,
                    'is_active' => true,
                ]);
            }
        }
    }
}
