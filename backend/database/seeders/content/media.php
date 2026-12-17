<?php

/*
 * The owner's own visuals, taken from the A-FRAME DREAM reference site (aframedream.framer.website) and converted to
 * WebP in database/seeders/assets/media. MediaSeeder copies them to the public disk (media/site/...), registers them
 * in the media library and assigns them to image fields that are still empty.
 *
 * The A-frame images are concept visuals: captions say so, and they are never presented as completed projects.
 */
return [
    // gallery captions read "<label> — <alt text>"
    'concept_label' => ['fr' => 'Visuel d’ambiance', 'ar' => 'صورة توضيحية', 'en' => 'Concept visual', 'es' => 'Imagen conceptual'],

    'files' => [
        'waterside' => [
            'file' => 'aframe-cabins-waterside-dusk.webp', 'folder' => 'gallery', 'category' => 'exterior',
            'alt' => [
                'fr' => 'Cabanes A-Frame éclairées au bord de l’eau, à la tombée du jour',
                'ar' => 'أكواخ A-Frame مضاءة على ضفة الماء عند الغروب',
                'en' => 'Lit A-frame cabins by the water at dusk',
                'es' => 'Cabañas A-Frame iluminadas junto al agua al anochecer',
            ],
        ],
        'lakeside' => [
            'file' => 'aframe-house-lakeside.webp', 'folder' => 'gallery', 'category' => 'exterior',
            'alt' => [
                'fr' => 'Maison A-Frame en bois au bord d’un lac, entourée de pins',
                'ar' => 'منزل A-Frame خشبي على ضفة بحيرة تحيط به أشجار الصنوبر',
                'en' => 'Wooden A-frame house on a lakeshore surrounded by pines',
                'es' => 'Casa A-Frame de madera a orillas de un lago rodeada de pinos',
            ],
        ],
        'golden_hour' => [
            'file' => 'aframe-house-golden-hour.webp', 'folder' => 'gallery', 'category' => 'exterior',
            'alt' => [
                'fr' => 'Façade vitrée d’une maison A-Frame à l’heure dorée',
                'ar' => 'واجهة زجاجية لمنزل A-Frame في ضوء الغروب الذهبي',
                'en' => 'Glazed A-frame façade at golden hour',
                'es' => 'Fachada acristalada de una casa A-Frame a la hora dorada',
            ],
        ],
        'interior' => [
            'file' => 'aframe-interior-living-room.webp', 'folder' => 'gallery', 'category' => 'interior',
            'alt' => [
                'fr' => 'Séjour sous une charpente A-Frame en bois apparent, ouvert sur la terrasse',
                'ar' => 'صالون تحت هيكل A-Frame خشبي ظاهر ومنفتح على الشرفة',
                'en' => 'Living room under an exposed timber A-frame, opening onto the terrace',
                'es' => 'Salón bajo una estructura A-Frame de madera vista, abierto a la terraza',
            ],
        ],
        'forest_path' => [
            'file' => 'aframe-cabins-forest-path.webp', 'folder' => 'gallery', 'category' => 'nature',
            'alt' => [
                'fr' => 'Trois cabanes A-Frame le long d’un chemin de pierre en forêt',
                'ar' => 'ثلاثة أكواخ A-Frame على طول ممر حجري في الغابة',
                'en' => 'Three A-frame cabins along a stone path in the forest',
                'es' => 'Tres cabañas A-Frame a lo largo de un camino de piedra en el bosque',
            ],
        ],
        'fire_pit' => [
            'file' => 'aframe-terrace-fire-pit.webp', 'folder' => 'gallery', 'category' => 'exterior',
            'alt' => [
                'fr' => 'Convives autour d’un brasero sur la terrasse d’une maison A-Frame',
                'ar' => 'ضيوف حول موقد نار على شرفة منزل A-Frame',
                'en' => 'Guests around a fire pit on the terrace of an A-frame house',
                'es' => 'Invitados alrededor de un fuego en la terraza de una casa A-Frame',
            ],
        ],
        'autumn' => [
            'file' => 'aframe-house-autumn-forest.webp', 'folder' => 'gallery', 'category' => 'nature',
            'alt' => [
                'fr' => 'Maison A-Frame sombre avec terrasse dans une forêt d’automne',
                'ar' => 'منزل A-Frame داكن مع شرفة في غابة خريفية',
                'en' => 'Dark A-frame house with a terrace in an autumn forest',
                'es' => 'Casa A-Frame oscura con terraza en un bosque otoñal',
            ],
        ],
        'team_samad' => [
            'file' => 'team-samad-benbou.webp', 'folder' => 'team',
            'alt' => ['fr' => 'Samad BENBOU', 'ar' => 'Samad BENBOU', 'en' => 'Samad BENBOU', 'es' => 'Samad BENBOU'],
        ],
        'team_soumiya' => [
            'file' => 'team-soumiya-taguiya.webp', 'folder' => 'team',
            'alt' => ['fr' => 'Soumiya TAGUIYA', 'ar' => 'Soumiya TAGUIYA', 'en' => 'Soumiya TAGUIYA', 'es' => 'Soumiya TAGUIYA'],
        ],
    ],

    // page => section => file key (only filled while the section's image is empty)
    'sections' => [
        'home' => ['hero' => 'waterside', 'about' => 'interior', 'investment' => 'lakeside'],
        'investment' => ['hero' => 'waterside'],
        'about' => ['hero' => 'forest_path', 'mission' => 'golden_hour'],
    ],

    // service key (content/services.php) => file key. Pools and landscaping keep placeholders until photographed.
    'services' => ['a-frame' => 'golden_hour', 'wooden-construction' => 'interior', 'outdoor-living' => 'fire_pit'],

    // project key (content/projects.php) => file key
    'projects' => ['nature-retreat-rn8' => 'waterside'],

    // blog post English slug => file key (the reference site's article on A-frame houses used this visual)
    'posts' => ['what-is-an-a-frame-house' => 'autumn'],

    // gallery collection => file keys (created only while that collection has no items)
    'gallery' => [
        'home' => ['waterside', 'interior', 'golden_hour', 'forest_path', 'lakeside', 'fire_pit', 'autumn'],
        'investment' => ['waterside', 'golden_hour', 'interior', 'lakeside', 'forest_path', 'fire_pit'],
    ],

    // default social sharing image (Settings → SEO) when none is set
    'og_image' => 'waterside',
];
