<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * CMS tables. Translatable columns are JSON objects keyed by locale: {"fr": "...", "ar": "...", "en": "...", "es": "..."}.
 * `published_locales` lists the locales in which an entry is visible on the public site (independent publishing per language).
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('settings', function (Blueprint $table) {
            $table->id();
            $table->string('key')->unique();          // e.g. contact.email, social.instagram, company.ice
            $table->string('group', 40)->index();     // contact, social, company, seo, documents, investment, general
            $table->json('value')->nullable();        // scalar, or {"fr":..,"ar":..} when translatable
            $table->boolean('is_translatable')->default(false);
            $table->boolean('is_public')->default(true); // exposed by /api/v1/site
            $table->timestamps();
        });

        Schema::create('media', function (Blueprint $table) {
            $table->id();
            $table->string('disk', 20)->default('public');
            $table->string('path');
            $table->string('original_name')->nullable();
            $table->string('mime', 120)->nullable();
            $table->unsignedBigInteger('size')->default(0);
            $table->unsignedInteger('width')->nullable();
            $table->unsignedInteger('height')->nullable();
            $table->json('alt')->nullable();
            $table->string('folder', 60)->default('general')->index();
            $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('services', function (Blueprint $table) {
            $table->id();
            $table->json('slug');
            $table->json('title');
            $table->json('subtitle')->nullable();
            $table->json('excerpt')->nullable();
            $table->json('body')->nullable();          // Markdown per locale
            $table->json('benefits')->nullable();      // {"fr": ["..", ".."], ...}
            $table->json('features')->nullable();      // {"fr": [{"title": "..", "text": ".."}], ...}
            $table->string('icon', 60)->nullable();    // lucide icon name
            $table->string('hero_image')->nullable();
            $table->json('gallery')->nullable();       // [{"path": "..", "alt": {"fr": ".."}}]
            $table->json('seo_title')->nullable();
            $table->json('seo_description')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_featured')->default(true);
            $table->string('status', 20)->default('draft')->index(); // draft | published | archived
            $table->json('published_locales')->nullable();
            $table->timestamps();
        });

        Schema::create('projects', function (Blueprint $table) {
            $table->id();
            $table->foreignId('service_id')->nullable()->constrained()->nullOnDelete();
            $table->json('slug');
            $table->json('title');
            $table->json('summary')->nullable();
            $table->json('body')->nullable();
            $table->json('location')->nullable();
            $table->unsignedSmallInteger('year')->nullable();
            $table->string('cover_image')->nullable();
            $table->json('gallery')->nullable();
            $table->json('facts')->nullable();         // {"fr": [{"label": "Surface", "value": "60 m²"}]}
            $table->json('seo_title')->nullable();
            $table->json('seo_description')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_featured')->default(false);
            $table->string('status', 20)->default('draft')->index();
            $table->json('published_locales')->nullable();
            $table->timestamps();
        });

        Schema::create('blog_categories', function (Blueprint $table) {
            $table->id();
            $table->json('slug');
            $table->json('name');
            $table->unsignedInteger('sort_order')->default(0);
            $table->timestamps();
        });

        Schema::create('blog_posts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('blog_category_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('author_id')->nullable()->constrained('users')->nullOnDelete();
            $table->json('slug');
            $table->json('title');
            $table->json('excerpt')->nullable();
            $table->json('body')->nullable();
            $table->string('cover_image')->nullable();
            $table->json('seo_title')->nullable();
            $table->json('seo_description')->nullable();
            $table->unsignedSmallInteger('reading_minutes')->default(4);
            $table->string('status', 20)->default('draft')->index();
            $table->json('published_locales')->nullable();
            $table->timestamp('published_at')->nullable()->index();
            $table->timestamps();
        });

        Schema::create('faqs', function (Blueprint $table) {
            $table->id();
            $table->string('context', 30)->default('general')->index(); // general | investment | service
            $table->foreignId('service_id')->nullable()->constrained()->cascadeOnDelete();
            $table->json('question');
            $table->json('answer');
            $table->unsignedInteger('sort_order')->default(0);
            $table->string('status', 20)->default('published')->index();
            $table->json('published_locales')->nullable();
            $table->timestamps();
        });

        Schema::create('gallery_items', function (Blueprint $table) {
            $table->id();
            $table->string('collection', 40)->default('home')->index(); // home | investment | about
            $table->string('category', 40)->nullable()->index();        // exterior, interior, structure, nature, pools, landscaping, construction
            $table->string('type', 10)->default('image');                // image | video
            $table->string('path')->nullable();                          // stored file or absolute URL
            $table->string('video_url')->nullable();                     // YouTube / MP4 URL for type=video
            $table->json('caption')->nullable();
            $table->json('alt')->nullable();
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        /*
         * Flexible editorial collections managed from the CMS:
         * why_choose, approach_steps, investment_features, investment_steps, project_highlights,
         * market_indicators, market_series, team_members, budget_options, investment_interests, testimonials.
         */
        Schema::create('collection_items', function (Blueprint $table) {
            $table->id();
            $table->string('group', 40)->index();
            $table->json('title')->nullable();
            $table->json('body')->nullable();
            $table->json('data')->nullable();          // non-translatable attributes: icon, image, value, unit, year, source, points...
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        /* Page sections (blocks) — each public page is composed of ordered, translatable sections. */
        Schema::create('page_sections', function (Blueprint $table) {
            $table->id();
            $table->string('page', 40)->index();      // home, about, investment, services, projects, blog, contact, privacy, footer
            $table->string('key', 60);                // hero, intro, about, services, projects, why, approach, investment, gallery, blog, faq, contact_cta ...
            $table->json('content')->nullable();      // {"fr": {"eyebrow": "..", "title": "..", "body": ".."}, "ar": {...}}
            $table->json('data')->nullable();         // non-translatable: images, links, video, counts
            $table->unsignedInteger('sort_order')->default(0);
            $table->boolean('is_active')->default(true);
            $table->json('published_locales')->nullable();
            $table->timestamps();
            $table->unique(['page', 'key']);
        });
    }

    public function down(): void
    {
        foreach (['page_sections', 'collection_items', 'gallery_items', 'faqs', 'blog_posts', 'blog_categories', 'projects', 'services', 'media', 'settings'] as $t) {
            Schema::dropIfExists($t);
        }
    }
};
