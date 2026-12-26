<?php

return [
    'name' => 'A-FRAME DREAM',
    'locales' => ['fr', 'ar', 'en', 'es'],
    'default_locale' => 'fr',
    // Where the company works: decides what "today" is and how times are written in notifications.
    'timezone' => 'Africa/Casablanca',
    // How long a CDN may keep public content before it looks for a newer version (0: never keeps it).
    'cdn_cache_seconds' => env('CDN_CACHE_SECONDS', 0),
    // Identifies the running version of the code. Two versions run side by side during a deployment and share the cache.
    'release' => env('VERCEL_DEPLOYMENT_ID', env('VERCEL_GIT_COMMIT_SHA', '')),
    // Prepare the database during the first request instead of before the start (see PrepareDatabase).
    'prepare_on_request' => (bool) env('PREPARE_ON_REQUEST', false),
    'frontend_url' => env('FRONTEND_URL', env('APP_URL')),

    // Address of the static website, written into the sitemap that `content:snapshot` exports.
    'static_url' => env('STATIC_SITE_URL', 'https://aframedream.vercel.app'),

    /* Localized first-level URL segments — keep in sync with frontend/src/lib/locales.ts (PAGE_SEGMENTS). */
    'routes' => [
        'home' => ['fr' => '', 'ar' => '', 'en' => '', 'es' => ''],
        'about' => ['fr' => 'a-propos', 'ar' => 'about', 'en' => 'about', 'es' => 'sobre-nosotros'],
        'services' => ['fr' => 'services', 'ar' => 'services', 'en' => 'services', 'es' => 'servicios'],
        'projects' => ['fr' => 'realisations', 'ar' => 'projects', 'en' => 'projects', 'es' => 'proyectos'],
        'investment' => ['fr' => 'investissement', 'ar' => 'investment', 'en' => 'investment', 'es' => 'inversion'],
        'blog' => ['fr' => 'blog', 'ar' => 'blog', 'en' => 'blog', 'es' => 'blog'],
        'contact' => ['fr' => 'contact', 'ar' => 'contact', 'en' => 'contact', 'es' => 'contacto'],
        'quote' => ['fr' => 'demande-de-devis', 'ar' => 'request-a-quote', 'en' => 'request-a-quote', 'es' => 'solicitar-presupuesto'],
        'privacy' => ['fr' => 'politique-de-confidentialite', 'ar' => 'privacy-policy', 'en' => 'privacy-policy', 'es' => 'politica-de-privacidad'],
        'support' => ['fr' => 'support', 'ar' => 'support', 'en' => 'support', 'es' => 'support'],
        'card' => ['fr' => 'card', 'ar' => 'card', 'en' => 'card', 'es' => 'card'],
        'booking' => ['fr' => 'rendez-vous', 'ar' => 'booking', 'en' => 'booking', 'es' => 'reservar-cita'],
        'signature' => ['fr' => 'signature', 'ar' => 'signature', 'en' => 'signature', 'es' => 'signature'],
        'guide' => ['fr' => 'guide-investissement', 'ar' => 'investment-guide', 'en' => 'investment-guide', 'es' => 'guia-de-inversion'],
    ],

    'guide' => [
        'link_ttl_minutes' => (int) env('GUIDE_LINK_TTL_MINUTES', 1440),
        'max_downloads_per_link' => (int) env('GUIDE_LINK_MAX_DOWNLOADS', 5),
        // A repeat request from the same email within this window reuses the existing lead instead of creating a duplicate.
        'duplicate_window_hours' => 24,
        'max_upload_kb' => 51200,
    ],

    'leads' => [
        'notify_emails' => array_filter(array_map('trim', explode(',', (string) env('LEADS_NOTIFY_EMAILS', '')))),
        'duplicate_window_minutes' => 10,
    ],

    'spa_index_path' => env('SPA_INDEX_PATH', base_path('../frontend/dist/index.html')),

    'pdf' => [
        // Directory containing licensed Madani Arabic TTF files (MadaniArabic-Regular.ttf, MadaniArabic-Bold.ttf).
        'arabic_font_dir' => env('PDF_ARABIC_FONT_DIR'),
    ],
];
