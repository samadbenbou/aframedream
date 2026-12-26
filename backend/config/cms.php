<?php

/*
 * CMS structure definitions shared by the admin editor and the public API.
 * `collections` — editorial lists stored in collection_items (group => description + data fields).
 * `pages` — the sections each public page is made of (page => [section keys]); content fields are free-form
 *           per locale (eyebrow, title, subtitle, body, cta_*), images/links go in `data`.
 */
return [
    'collections' => [
        'why_choose' => ['label' => 'Why choose A-FRAME DREAM', 'data' => ['icon']],
        'approach_steps' => ['label' => 'Construction approach steps', 'data' => ['icon']],
        'investment_features' => ['label' => 'Investment feature cards', 'data' => ['icon', 'image']],
        'investment_steps' => ['label' => 'Investment process steps', 'data' => []],
        'investment_facts' => ['label' => 'Investment in a few figures (the title is the figure)', 'data' => ['icon']],
        'build_stages' => ['label' => 'Construction stages', 'data' => ['icon', 'image', 'cost_min', 'cost_max', 'weeks_min', 'weeks_max']],
        'estate_views' => ['label' => 'The site from above (3D pictures)', 'data' => ['image']],
        'investor_abroad' => ['label' => 'Investing from abroad', 'data' => ['icon']],
        'project_land' => ['label' => 'Where we want to build', 'data' => ['icon']],
        'project_highlights' => ['label' => 'Project overview highlights', 'data' => ['icon']],
        'market_indicators' => ['label' => 'Tourism market indicators (KPI cards)', 'data' => ['value', 'unit', 'year', 'change', 'scope', 'source', 'source_url']],
        'market_series' => ['label' => 'Tourism market charts (time series)', 'data' => ['unit', 'points', 'source', 'source_url', 'chart']],
        'location_highlights' => ['label' => 'Project location highlights (Marrakech – Essaouira, RN8)', 'data' => ['icon', 'value']],
        'team_members' => ['label' => 'Founders & team', 'data' => ['image', 'linkedin']],
        'budget_options' => ['label' => 'Investment budget options (guide form)', 'data' => ['value']],
        'contact_budget_options' => ['label' => 'Project budget options (contact / quote form)', 'data' => ['value']],
        'investment_interests' => ['label' => 'Investment interest options', 'data' => ['value']],
        'testimonials' => ['label' => 'Testimonials', 'data' => ['author', 'role', 'image']],
        'stats' => ['label' => 'Company figures (only verified figures)', 'data' => ['value', 'unit', 'source']],
    ],

    'pages' => [
        'home' => ['hero', 'paths', 'intro', 'about', 'services', 'projects', 'why', 'approach', 'investment', 'gallery', 'blog', 'faq', 'contact_cta'],
        'about' => ['hero', 'story', 'mission', 'values', 'team', 'contact_cta'],
        'services' => ['hero', 'contact_cta'],
        'projects' => ['hero', 'contact_cta'],
        'investment' => ['hero', 'brief', 'estate', 'model', 'build', 'tour', 'market', 'location', 'land', 'abroad', 'process', 'who', 'faq', 'cta', 'disclaimer', 'overview', 'features', 'gallery'],
        'blog' => ['hero'],
        'contact' => ['hero', 'details'],
        'quote' => ['hero'],
        'guide' => ['hero', 'success'],
        'privacy' => ['content'],
        'footer' => ['brand', 'newsletter'],
    ],
];
