<?php

namespace Database\Seeders;

use App\Models\BlogCategory;
use App\Models\BlogPost;
use App\Models\CollectionItem;
use App\Models\Faq;
use App\Models\PageSection;
use App\Models\Project;
use App\Models\Service;
use App\Support\Cms\CmsCache;
use App\Support\Locales;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

/**
 * Editorial content in fr / ar / en / es (database/seeders/content/*). Idempotent and non-destructive:
 * page sections are created when missing, and each content type is only seeded while its table is empty,
 * so re-running never overwrites edits made in the admin CMS.
 *
 * No invented projects, clients, testimonials or figures. Images (the owner's own visuals, and captioned stock photos
 * for the services) are attached afterwards by MediaSeeder, which only fills empty image fields.
 */
class ContentSeeder extends Seeder
{
    private const DIR = __DIR__.'/content';

    public function run(): void
    {
        $this->pages();
        $services = $this->services();
        $this->faqs($services);
        $this->projects($services);
        $this->collections();
        $this->blog();

        CmsCache::bump();
    }

    private function pages(): void
    {
        $other = require self::DIR.'/pages/other.php';
        $pages = array_merge($other, [
            'home' => require self::DIR.'/pages/home.php',
            'investment' => require self::DIR.'/pages/investment.php',
            'privacy' => require self::DIR.'/pages/privacy.php',
        ]);

        foreach (config('cms.pages') as $page => $keys) {
            foreach (array_values($keys) as $order => $key) {
                $section = $pages[$page][$key] ?? null;
                PageSection::firstOrCreate(['page' => $page, 'key' => $key], [
                    'content' => $section['content'] ?? [],
                    'data' => $section['data'] ?? [],
                    'sort_order' => $order,
                    'is_active' => $section !== null && ($section['is_active'] ?? true),
                    'published_locales' => $section !== null ? $this->localesOf($section['content'] ?? []) : [],
                ]);
            }
        }
    }

    /** @return array<string, int> service key => id */
    private function services(): array
    {
        $data = require self::DIR.'/services.php';
        $byKey = [];

        if (Service::query()->exists()) {
            foreach ($data as $key => $service) {
                $byKey[$key] = Service::query()->whereSlug($service['slug']['en'], 'en')->value('id');
            }

            return array_filter($byKey);
        }

        $order = 0;
        foreach ($data as $key => $service) {
            $fields = ['title', 'subtitle', 'excerpt', 'body', 'benefits', 'features', 'seo_title', 'seo_description'];
            $attributes = [
                'slug' => $service['slug'],
                'icon' => $service['icon'] ?? null,
                'hero_image' => null,
                'gallery' => [],
                'sort_order' => $order++,
                'is_featured' => true,
                'status' => 'published',
                'published_locales' => Locales::ALL,
            ];
            foreach ($fields as $field) {
                $attributes[$field] = $this->pluck($service, $field);
            }
            $byKey[$key] = Service::create($attributes)->id;
        }

        return $byKey;
    }

    private function faqs(array $services): void
    {
        if (Faq::query()->exists()) {
            return;
        }
        $data = require self::DIR.'/faqs.php';

        $sets = ['general' => $data['general'], 'investment' => $data['investment']] + require self::DIR.'/regional_faqs.php';
        foreach ($sets as $context => $faqs) {
            foreach ($faqs as $order => $faq) {
                $this->faq($faq, $context, null, $order);
            }
        }
        foreach ($data['service'] as $serviceKey => $faqs) {
            if (! isset($services[$serviceKey])) {
                continue;
            }
            foreach ($faqs as $order => $faq) {
                $this->faq($faq, 'service', $services[$serviceKey], $order);
            }
        }
    }

    private function faq(array $faq, string $context, ?int $serviceId, int $order): void
    {
        Faq::create([
            'context' => $context,
            'service_id' => $serviceId,
            'question' => $faq['question'],
            'answer' => $faq['answer'],
            'sort_order' => $order,
            'status' => 'published',
            'published_locales' => $this->localesOf($faq['question']),
        ]);
    }

    private function projects(array $services): void
    {
        if (Project::query()->exists()) {
            return;
        }
        foreach (require self::DIR.'/projects.php' as $order => $project) {
            Project::create([
                'service_id' => $services[$project['service']] ?? null,
                'slug' => $project['slug'],
                'title' => $project['title'],
                'summary' => $project['summary'],
                'body' => $project['body'],
                'location' => $project['location'],
                'year' => $project['year'],
                'cover_image' => null,
                'gallery' => [],
                'facts' => $project['facts'],
                'seo_title' => $project['seo_title'],
                'seo_description' => $project['seo_description'],
                'sort_order' => $order,
                'is_featured' => $project['is_featured'],
                'status' => 'published',
                'published_locales' => $this->localesOf($project['title']),
            ]);
        }
    }

    private function collections(): void
    {
        foreach (require self::DIR.'/collections.php' as $group => $items) {
            if (CollectionItem::query()->where('group', $group)->exists()) {
                continue;
            }
            foreach ($items as $order => $item) {
                CollectionItem::create([
                    'group' => $group,
                    'title' => $item['title'],
                    'body' => $item['body'],
                    'data' => $item['data'] ?? [],
                    'sort_order' => $order,
                    'is_active' => $item['is_active'] ?? true,
                ]);
            }
        }
    }

    private function blog(): void
    {
        $data = require self::DIR.'/blog.php';

        $categories = [];
        $order = 0;
        foreach ($data['categories'] as $key => $category) {
            $categories[$key] = BlogCategory::query()->whereSlug($category['slug']['en'], 'en')->value('id')
                ?? BlogCategory::create($category + ['sort_order' => $order])->id;
            $order++;
        }

        if (BlogPost::query()->exists()) {
            return;
        }
        foreach ($data['posts'] as $post) {
            self::createPost($post, $categories[$post['category']] ?? null);
        }
    }

    /** One article of content/blog.php (also used by migrations that add articles to a site already in use). */
    public static function createPost(array $post, ?int $categoryId): BlogPost
    {
        return BlogPost::create([
            'blog_category_id' => $categoryId,
            'author_id' => null,
            'slug' => $post['slug'],
            'title' => $post['title'],
            'excerpt' => $post['excerpt'],
            'body' => $post['body'],
            'cover_image' => null,
            'seo_title' => $post['title'],
            'seo_description' => $post['seo_description'],
            'reading_minutes' => $post['reading_minutes'],
            'status' => 'published',
            'published_locales' => self::localesOf($post['title']),
            'published_at' => Carbon::parse($post['published_at']),
        ]);
    }

    /** {fr: {...}, en: {...}} for one field of a service defined per locale. */
    private function pluck(array $item, string $field): array
    {
        $out = [];
        foreach (Locales::ALL as $locale) {
            if (isset($item[$locale][$field])) {
                $out[$locale] = $item[$locale][$field];
            }
        }

        return $out;
    }

    /** Locales that have content, in canonical order. */
    private static function localesOf(array $translations): array
    {
        return array_values(array_filter(Locales::ALL, fn ($l) => ! empty($translations[$l] ?? null)));
    }
}
