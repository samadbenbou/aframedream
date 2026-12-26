<?php

/*
 * The owner's own visuals, taken from the A-FRAME DREAM reference site (aframedream.framer.website) and converted to
 * WebP in database/seeders/assets/media. MediaSeeder copies them to the public disk (media/site/...), registers them
 * in the media library and assigns them to image fields that are still empty.
 *
 * Files named unsplash-* are free stock photos that illustrate the services until the owner has photos of real work.
 *
 * The A-frame images are concept visuals: captions say so, and they are never presented as completed projects.
 */
return [
    // gallery captions read "<label> — <alt text>"
    'concept_label' => ['fr' => 'Visuel d’ambiance', 'ar' => 'صورة توضيحية', 'en' => 'Concept visual', 'es' => 'Imagen conceptual'],

    // service gallery captions read "<label> — <alt text>"
    'stock_label' => ['fr' => 'Photo d’illustration', 'ar' => 'صورة للتوضيح', 'en' => 'Illustrative photo', 'es' => 'Foto ilustrativa'],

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

        // Free photos from Unsplash (unsplash.com/license): illustrations only, never presented as completed projects.
        'u_timber_frame' => [ // images.unsplash.com/photo-1516880711640-ef7db81be3e1
            'file' => 'unsplash-timber-frame-crew.webp', 'folder' => 'services',
            'alt' => ['fr' => 'Charpentiers montant la charpente d’un bâtiment en bois', 'ar' => 'نجّارون يركّبون هيكل مبنى خشبي', 'en' => 'Carpenters raising the frame of a wooden building', 'es' => 'Carpinteros montando la estructura de un edificio de madera'],
        ],
        'u_carpenter' => [ // images.unsplash.com/photo-1589939705384-5185137a7f0f
            'file' => 'unsplash-carpenter-timber-beam.webp', 'folder' => 'services',
            'alt' => ['fr' => 'Charpentier préparant une poutre en bois', 'ar' => 'نجّار يحضّر عارضة خشبية', 'en' => 'Carpenter preparing a timber beam', 'es' => 'Carpintero preparando una viga de madera'],
        ],
        'u_saw' => [ // images.unsplash.com/photo-1513467535987-fd81bc7d62f8
            'file' => 'unsplash-cutting-timber.webp', 'folder' => 'services',
            'alt' => ['fr' => 'Découpe de pièces de bois à la scie circulaire', 'ar' => 'قطع الخشب بالمنشار الدائري', 'en' => 'Cutting timber with a circular saw', 'es' => 'Corte de madera con sierra circular'],
        ],
        'u_plans' => [ // images.unsplash.com/photo-1503387762-592deb58ef4e
            'file' => 'unsplash-architect-drawing-plans.webp', 'folder' => 'services',
            'alt' => ['fr' => 'Architecte dessinant les plans d’une maison', 'ar' => 'مهندس معماري يرسم مخطّطات منزل', 'en' => 'Architect drawing the plans of a house', 'es' => 'Arquitecto dibujando los planos de una casa'],
        ],
        'u_aframe_forest' => [ // images.unsplash.com/photo-1601918774946-25832a4be0d6
            'file' => 'unsplash-a-frame-cabin-forest.webp', 'folder' => 'services',
            'alt' => ['fr' => 'Cabane A-Frame illuminée dans une forêt', 'ar' => 'كوخ A-Frame مضاء وسط الغابة', 'en' => 'A-frame cabin with lights in a forest', 'es' => 'Cabaña A-Frame iluminada en un bosque'],
        ],
        'u_aframe_forest_large' => [ // images.unsplash.com/photo-1601918774946-25832a4be0d6 (2400 px, full-width home photo)
            'file' => 'unsplash-a-frame-cabin-forest-large.webp', 'folder' => 'pages',
            'alt' => ['fr' => 'Cabane A-Frame illuminée dans une forêt', 'ar' => 'كوخ A-Frame مضاء وسط الغابة', 'en' => 'A-frame cabin with lights in a forest', 'es' => 'Cabaña A-Frame iluminada en un bosque'],
        ],
        'u_aframe_facade' => [ // images.unsplash.com/photo-1525113990976-399835c43838
            'file' => 'unsplash-a-frame-cabin-facade.webp', 'folder' => 'services',
            'alt' => ['fr' => 'Façade d’une cabane A-Frame sous les arbres', 'ar' => 'واجهة كوخ A-Frame تحت الأشجار', 'en' => 'Front of an A-frame cabin under the trees', 'es' => 'Fachada de una cabaña A-Frame bajo los árboles'],
        ],
        'u_aframe_interior' => [ // images.unsplash.com/photo-1591825729269-caeb344f6df2
            'file' => 'unsplash-wooden-attic-living-room.webp', 'folder' => 'services',
            'alt' => ['fr' => 'Séjour lumineux sous une charpente en bois', 'ar' => 'صالون مضيء تحت سقف خشبي', 'en' => 'Bright living room under a timber roof', 'es' => 'Salón luminoso bajo un techo de madera'],
        ],
        'u_pool_garden' => [ // images.unsplash.com/photo-1576013551627-0cc20b96c2a7
            'file' => 'unsplash-pool-mediterranean-garden.webp', 'folder' => 'services',
            'alt' => ['fr' => 'Piscine dans un jardin méditerranéen en pierre', 'ar' => 'مسبح وسط حديقة متوسطية من الحجر', 'en' => 'Pool in a stone-walled Mediterranean garden', 'es' => 'Piscina en un jardín mediterráneo de piedra'],
        ],
        'u_pool_deck' => [ // images.unsplash.com/photo-1566073771259-6a8506099945
            'file' => 'unsplash-pool-wooden-house-deck.webp', 'folder' => 'services',
            'alt' => ['fr' => 'Piscine et terrasse bois devant une maison en bois', 'ar' => 'مسبح وشرفة خشبية أمام منزل خشبي', 'en' => 'Pool and timber deck in front of a wooden house', 'es' => 'Piscina y terraza de madera frente a una casa de madera'],
        ],
        'u_pool_works' => [ // images.unsplash.com/photo-1591588582259-e675bd2e6088
            'file' => 'unsplash-excavation-site-visit.webp', 'folder' => 'services',
            'alt' => ['fr' => 'Visite de chantier au-dessus d’une fouille en cours', 'ar' => 'زيارة ورش فوق حفرة قيد الأشغال', 'en' => 'Site visit above an excavation in progress', 'es' => 'Visita de obra sobre una excavación en curso'],
        ],
        'u_pool_top' => [ // images.unsplash.com/photo-1562778612-e1e0cda9915c
            'file' => 'unsplash-pool-from-above.webp', 'folder' => 'services',
            'alt' => ['fr' => 'Bassin et plages en bois vus du ciel', 'ar' => 'حوض وممرّات خشبية من الأعلى', 'en' => 'Pool and timber surround seen from above', 'es' => 'Piscina y entarimado de madera vistos desde arriba'],
        ],
        'u_pool_dusk' => [ // images.unsplash.com/photo-1572331165267-854da2b10ccc
            'file' => 'unsplash-pool-terrace-sunset.webp', 'folder' => 'services',
            'alt' => ['fr' => 'Piscine et transats au coucher du soleil', 'ar' => 'مسبح وكراسي استرخاء عند الغروب', 'en' => 'Pool and loungers at sunset', 'es' => 'Piscina y tumbonas al atardecer'],
        ],
        'u_solar_install' => [ // images.unsplash.com/photo-1624397640148-949b1732bb0a
            'file' => 'unsplash-solar-panel-roof-installation.webp', 'folder' => 'services',
            'alt' => ['fr' => 'Pose d’un panneau solaire sur une toiture', 'ar' => 'تركيب لوح شمسي على سقف', 'en' => 'Fitting a solar panel on a roof', 'es' => 'Colocación de un panel solar en un tejado'],
        ],
        'u_solar_field' => [ // images.unsplash.com/photo-1509391366360-2e959784a276
            'file' => 'unsplash-solar-panels-ground.webp', 'folder' => 'services',
            'alt' => ['fr' => 'Panneaux solaires installés au sol', 'ar' => 'ألواح شمسية مركّبة على الأرض', 'en' => 'Ground-mounted solar panels', 'es' => 'Paneles solares instalados en el suelo'],
        ],
        'u_solar_sky' => [ // images.unsplash.com/photo-1508514177221-188b1cf16e9d
            'file' => 'unsplash-solar-panels-blue-sky.webp', 'folder' => 'services',
            'alt' => ['fr' => 'Rangée de panneaux solaires sous un ciel bleu', 'ar' => 'صف من الألواح الشمسية تحت سماء زرقاء', 'en' => 'Row of solar panels under a blue sky', 'es' => 'Hilera de paneles solares bajo un cielo azul'],
        ],
        'u_solar_sunset' => [ // images.unsplash.com/photo-1613665813446-82a78c468a1d
            'file' => 'unsplash-solar-panels-sunset.webp', 'folder' => 'services',
            'alt' => ['fr' => 'Panneaux solaires sur un toit au coucher du soleil', 'ar' => 'ألواح شمسية على سطح عند الغروب', 'en' => 'Rooftop solar panels at sunset', 'es' => 'Paneles solares en un tejado al atardecer'],
        ],
        'u_plant_hands' => [ // images.unsplash.com/photo-1542601906990-b4d3fb778b09
            'file' => 'unsplash-hands-planting-seedling.webp', 'folder' => 'services',
            'alt' => ['fr' => 'Mains tenant un jeune plant prêt à être mis en terre', 'ar' => 'يدان تحملان شتلة جاهزة للغرس', 'en' => 'Hands holding a young plant ready to go into the ground', 'es' => 'Manos sosteniendo una planta joven lista para plantar'],
        ],
        'u_garden_path' => [ // images.unsplash.com/photo-1585320806297-9794b3e4eeae
            'file' => 'unsplash-garden-path-flowers.webp', 'folder' => 'services',
            'alt' => ['fr' => 'Allée de jardin bordée d’arbustes en fleurs', 'ar' => 'ممرّ حديقة تحفّه شجيرات مزهرة', 'en' => 'Garden path lined with flowering shrubs', 'es' => 'Sendero de jardín bordeado de arbustos en flor'],
        ],
        'u_seedlings' => [ // images.unsplash.com/photo-1530836369250-ef72a3f5cda8
            'file' => 'unsplash-planting-seedlings.webp', 'folder' => 'services',
            'alt' => ['fr' => 'Repiquage de jeunes plants', 'ar' => 'نقل الشتلات الصغيرة', 'en' => 'Potting on young seedlings', 'es' => 'Trasplante de plantas jóvenes'],
        ],
        'u_soil' => [ // images.unsplash.com/photo-1416879595882-3373a0480b5b
            'file' => 'unsplash-soil-garden-trowel.webp', 'folder' => 'services',
            'alt' => ['fr' => 'Terreau et outils de plantation', 'ar' => 'تربة وأدوات الغرس', 'en' => 'Potting soil and planting tools', 'es' => 'Sustrato y herramientas de plantación'],
        ],
        'u_garden_lights' => [ // images.unsplash.com/photo-1560749003-f4b1e17e2dff
            'file' => 'unsplash-garden-string-lights.webp', 'folder' => 'services',
            'alt' => ['fr' => 'Jardin et pergola éclairés en soirée', 'ar' => 'حديقة وبرجولة مضاءتان مساءً', 'en' => 'Garden and pergola lit in the evening', 'es' => 'Jardín y pérgola iluminados por la noche'],
        ],
        'u_deck_open' => [ // images.unsplash.com/photo-1604014237800-1c9102c219da
            'file' => 'unsplash-open-living-timber-deck.webp', 'folder' => 'services',
            'alt' => ['fr' => 'Séjour ouvert sur une terrasse en bois', 'ar' => 'صالون مفتوح على شرفة خشبية', 'en' => 'Living room opening onto a timber deck', 'es' => 'Salón abierto a una terraza de madera'],
        ],
        'u_house_garden' => [ // images.unsplash.com/photo-1600585154340-be6161a56a0c
            'file' => 'unsplash-house-garden-evening.webp', 'folder' => 'services',
            'alt' => ['fr' => 'Maison contemporaine ouverte sur son jardin', 'ar' => 'منزل عصري مفتوح على حديقته', 'en' => 'Contemporary house opening onto its garden', 'es' => 'Casa contemporánea abierta a su jardín'],
        ],

        // Blog covers
        'u_morocco_kasbah' => [ // images.unsplash.com/photo-1489749798305-4fea3ae63d43
            'file' => 'unsplash-morocco-kasbah-palm-grove.webp', 'folder' => 'blog',
            'alt' => ['fr' => 'Kasbah et palmeraie dans une vallée du sud du Maroc', 'ar' => 'قصبة وواحة نخيل في وادٍ بجنوب المغرب', 'en' => 'Kasbah and palm grove in a southern Moroccan valley', 'es' => 'Kasba y palmeral en un valle del sur de Marruecos'],
        ],
        'u_koutoubia' => [ // images.unsplash.com/photo-1597212618440-806262de4f6b
            'file' => 'unsplash-marrakech-koutoubia-atlas.webp', 'folder' => 'blog',
            'alt' => ['fr' => 'Minaret de la Koutoubia à Marrakech devant l’Atlas enneigé', 'ar' => 'صومعة الكتبية في مراكش أمام الأطلس المكسو بالثلج', 'en' => 'Koutoubia minaret in Marrakech with the snowy Atlas behind', 'es' => 'Minarete de la Koutoubia en Marrakech ante el Atlas nevado'],
        ],
        'u_hikers' => [ // images.unsplash.com/photo-1551632811-561732d1e306
            'file' => 'unsplash-hikers-snowy-mountains.webp', 'folder' => 'blog',
            'alt' => ['fr' => 'Randonneurs sur un sentier face à des sommets enneigés', 'ar' => 'متنزهون على مسلك أمام قمم مكسوة بالثلج', 'en' => 'Hikers on a trail facing snowy peaks', 'es' => 'Senderistas en un camino frente a cumbres nevadas'],
        ],
        'u_dunes' => [ // images.unsplash.com/photo-1559586616-361e18714958
            'file' => 'unsplash-desert-dunes-camels.webp', 'folder' => 'blog',
            'alt' => ['fr' => 'Dromadaires sur des dunes orangées', 'ar' => 'جمال فوق كثبان برتقالية', 'en' => 'Camels on orange dunes', 'es' => 'Dromedarios sobre dunas anaranjadas'],
        ],
        'u_stadium' => [ // images.unsplash.com/photo-1522778119026-d647f0596c20
            'file' => 'unsplash-football-stadium.webp', 'folder' => 'blog',
            'alt' => ['fr' => 'Stade de football un soir de match', 'ar' => 'ملعب كرة قدم في ليلة مباراة', 'en' => 'Football stadium on a match night', 'es' => 'Estadio de fútbol en una noche de partido'],
        ],
        'u_hillside_house' => [ // images.unsplash.com/photo-1542718610-a1d656d1884c
            'file' => 'unsplash-wooden-house-hillside-sunset.webp', 'folder' => 'blog',
            'alt' => ['fr' => 'Maison en bois sur une colline au coucher du soleil', 'ar' => 'منزل خشبي على تلة عند الغروب', 'en' => 'Wooden house on a hillside at sunset', 'es' => 'Casa de madera en una ladera al atardecer'],
        ],
        'u_forest_cabin' => [ // images.unsplash.com/photo-1587061949409-02df41d5e562
            'file' => 'unsplash-wooden-cabin-tall-forest.webp', 'folder' => 'blog',
            'alt' => ['fr' => 'Cabane en bois au toit pentu dans une haute forêt', 'ar' => 'كوخ خشبي بسقف منحدر وسط غابة عالية', 'en' => 'Steep-roofed wooden cabin in a tall forest', 'es' => 'Cabaña de madera de tejado inclinado en un bosque alto'],
        ],
        'u_milky_way' => [ // images.unsplash.com/photo-1519681393784-d120267933ba
            'file' => 'unsplash-milky-way-mountains.webp', 'folder' => 'blog',
            'alt' => ['fr' => 'Voie lactée au-dessus de montagnes enneigées', 'ar' => 'درب التبانة فوق جبال مكسوة بالثلج', 'en' => 'Milky Way above snowy mountains', 'es' => 'Vía Láctea sobre montañas nevadas'],
        ],
        'u_boathouse' => [ // images.unsplash.com/photo-1470770841072-f978cf4d019e
            'file' => 'unsplash-mountain-lake-wooden-boathouse.webp', 'folder' => 'blog',
            'alt' => ['fr' => 'Maison en bois sur pilotis au bord d’un lac de montagne', 'ar' => 'منزل خشبي على أعمدة فوق بحيرة جبلية', 'en' => 'Wooden house on stilts on a mountain lake', 'es' => 'Casa de madera sobre pilotes en un lago de montaña'],
        ],
        'u_zellige' => [ // images.unsplash.com/photo-1539020140153-e479b8c22e70
            'file' => 'unsplash-moroccan-zellige-fountains.webp', 'folder' => 'blog',
            'alt' => ['fr' => 'Fontaines marocaines en zellige et plâtre sculpté', 'ar' => 'نافورات مغربية من الزليج والجبص المنقوش', 'en' => 'Moroccan fountains in zellige tiles and carved plaster', 'es' => 'Fuentes marroquíes de zellige y yeso tallado'],
        ],
        'u_field' => [ // images.unsplash.com/photo-1500382017468-9049fed747ef
            'file' => 'unsplash-field-at-sunset.webp', 'folder' => 'blog',
            'alt' => ['fr' => 'Champ cultivé au coucher du soleil', 'ar' => 'حقل مزروع عند غروب الشمس', 'en' => 'Cultivated field at sunset', 'es' => 'Campo cultivado al atardecer'],
        ],
        'u_signing' => [ // images.unsplash.com/photo-1450101499163-c8848c66ca85
            'file' => 'unsplash-signing-documents.webp', 'folder' => 'blog',
            'alt' => ['fr' => 'Signature de documents sur un bureau', 'ar' => 'توقيع وثائق على مكتب', 'en' => 'Signing documents at a desk', 'es' => 'Firma de documentos en un escritorio'],
        ],
        'u_site_workers' => [ // images.unsplash.com/photo-1504307651254-35680f356dfd
            'file' => 'unsplash-construction-site-workers.webp', 'folder' => 'blog',
            'alt' => ['fr' => 'Ouvriers sur un grand chantier', 'ar' => 'عمال في ورش بناء كبير', 'en' => 'Workers on a large construction site', 'es' => 'Obreros en una gran obra'],
        ],
        'u_planning' => [ // images.unsplash.com/photo-1454165804606-c3d57bc86b40
            'file' => 'unsplash-planning-meeting-laptops.webp', 'folder' => 'blog',
            'alt' => ['fr' => 'Réunion de travail autour d’un plan de financement', 'ar' => 'اجتماع عمل حول خطة تمويل', 'en' => 'Working meeting over a financing plan', 'es' => 'Reunión de trabajo sobre un plan de financiación'],
        ],

        // Construction stages: 3D images of the concept, made with tools/cabin-tour/stages.py
        'stage_1' => [
            'file' => 'build-stage-1-land.webp', 'folder' => 'investment', 'category' => 'exterior',
            'alt' => ['fr' => 'Terrain piquété avant la construction', 'ar' => 'أرض محدّدة المعالم قبل البناء', 'en' => 'Marked-out land before construction', 'es' => 'Terreno marcado antes de la construcción'],
        ],
        'stage_2' => [
            'file' => 'build-stage-2-foundation.webp', 'folder' => 'investment', 'category' => 'exterior',
            'alt' => ['fr' => 'Base du plancher sur plots et bois livré', 'ar' => 'قاعدة الأرضية على دعامات مع الخشب المُسلَّم', 'en' => 'Floor base on footings, with the timber delivered', 'es' => 'Base del suelo sobre zapatas y madera entregada'],
        ],
        'stage_3' => [
            'file' => 'build-stage-3-frame.webp', 'folder' => 'investment', 'category' => 'exterior',
            'alt' => ['fr' => 'Charpente en bois en forme de A', 'ar' => 'هيكل خشبي على شكل حرف A', 'en' => 'Wooden frame in the shape of an A', 'es' => 'Estructura de madera en forma de A'],
        ],
        'stage_4' => [
            'file' => 'build-stage-4-envelope.webp', 'folder' => 'investment', 'category' => 'exterior',
            'alt' => ['fr' => 'Cabane fermée par sa toiture métallique et ses vitrages', 'ar' => 'كوخ مغلق بسقفه المعدني وواجهته الزجاجية', 'en' => 'Cabin closed by its metal roof and glazing', 'es' => 'Cabaña cerrada con cubierta metálica y cristales'],
        ],
        'stage_5' => [
            'file' => 'build-stage-5-fit-out.webp', 'folder' => 'investment', 'category' => 'exterior',
            'alt' => ['fr' => 'Cabane avec terrasse, intérieur et piscine', 'ar' => 'كوخ مع شرفة وتجهيز داخلي ومسبح', 'en' => 'Cabin with terrace, interior and pool', 'es' => 'Cabaña con terraza, interior y piscina'],
        ],
        'stage_6' => [
            'file' => 'build-stage-6-ready.webp', 'folder' => 'investment', 'category' => 'exterior',
            'alt' => ['fr' => 'Cabane A-Frame terminée, avec jardin et piscine', 'ar' => 'كوخ A-Frame مكتمل مع حديقة ومسبح', 'en' => 'Finished A-frame cabin with garden and pool', 'es' => 'Cabaña A-Frame terminada, con jardín y piscina'],
        ],

        // The whole site: 3D images of the concept, made with tools/cabin-tour/estate.py
        'estate_overview' => [
            'file' => 'estate-overview.webp', 'folder' => 'investment', 'category' => 'exterior',
            'alt' => ['fr' => 'Vue de drone en 3D : quatre cabanes, le restaurant, le café et la clôture au bord de la RN8', 'ar' => 'منظر جوي ثلاثي الأبعاد: أربعة أكواخ ومطعم ومقهى وسياج بجانب الطريق الوطنية رقم 8', 'en' => '3D drone view: four cabins, the restaurant, the café and the fence beside the RN8', 'es' => 'Vista de dron en 3D: cuatro cabañas, el restaurante, la cafetería y la valla junto a la RN8'],
        ],
        'estate_cabins' => [
            'file' => 'estate-cabins.webp', 'folder' => 'investment', 'category' => 'exterior',
            'alt' => ['fr' => 'Image 3D : cabanes avec piscine et promeneurs sur les allées', 'ar' => 'صورة ثلاثية الأبعاد: أكواخ بمسابحها ونزلاء يمشون في الممرات', 'en' => '3D image: cabins with pools and guests on the footpaths', 'es' => 'Imagen 3D: cabañas con piscina y huéspedes en los senderos'],
        ],
        'estate_entrance' => [
            'file' => 'estate-entrance.webp', 'folder' => 'investment', 'category' => 'exterior',
            'alt' => ['fr' => 'Image 3D : portail en bois sur la RN8, restaurant et parking', 'ar' => 'صورة ثلاثية الأبعاد: بوابة خشبية على الطريق الوطنية رقم 8 ومطعم وموقف سيارات', 'en' => '3D image: timber gate on the RN8, restaurant and car park', 'es' => 'Imagen 3D: portón de madera en la RN8, restaurante y aparcamiento'],
        ],
        'estate_above' => [
            'file' => 'estate-above.webp', 'folder' => 'investment', 'category' => 'exterior',
            'alt' => ['fr' => 'Plan du domaine en 3D vu d’en haut : allées, panneaux solaires et château d’eau en bois', 'ar' => 'مخطط الموقع ثلاثي الأبعاد من الأعلى: الممرات والألواح الشمسية وخزان الماء الخشبي', 'en' => '3D plan of the site from above: footpaths, solar panels and wooden water tower', 'es' => 'Plano 3D del terreno desde arriba: senderos, paneles solares y torre de agua de madera'],
        ],
    ],

    // collection group => file keys, in the order of its items (only filled while an item has no image)
    'collections' => ['build_stages' => ['stage_1', 'stage_2', 'stage_3', 'stage_4', 'stage_5', 'stage_6'], 'estate_views' => ['estate_overview', 'estate_cabins', 'estate_entrance', 'estate_above']],

    // page => section => file key (only filled while the section's image is empty)
    'sections' => [
        'home' => ['hero' => 'u_aframe_forest_large', 'about' => 'interior', 'investment' => 'lakeside'],
        'investment' => ['hero' => 'waterside'],
        'about' => ['hero' => 'forest_path', 'mission' => 'golden_hour'],
    ],

    // service key (content/services.php) => file key
    'services' => [
        'wooden-construction' => 'u_timber_frame', 'a-frame' => 'golden_hour', 'pools' => 'u_pool_garden',
        'solar' => 'u_solar_install', 'landscaping' => 'u_plant_hands', 'outdoor-living' => 'fire_pit',
    ],

    // service key => file keys of its page gallery (only filled while empty)
    'service_galleries' => [
        'wooden-construction' => ['u_carpenter', 'u_saw', 'u_plans'],
        'a-frame' => ['u_aframe_forest', 'u_aframe_facade', 'u_aframe_interior'],
        'pools' => ['u_pool_deck', 'u_pool_works', 'u_pool_top'],
        'solar' => ['u_solar_field', 'u_solar_sky', 'u_solar_sunset'],
        'landscaping' => ['u_garden_path', 'u_seedlings', 'u_soil'],
        'outdoor-living' => ['u_garden_lights', 'u_deck_open', 'u_house_garden'],
    ],

    // project key (content/projects.php) => file key
    'projects' => ['nature-retreat-rn8' => 'waterside'],

    // blog post English slug => file key (the reference site's article on A-frame houses used this visual)
    'posts' => [
        'what-is-an-a-frame-house' => 'autumn',
        'designing-a-swimming-pool-for-marrakech-climate' => 'u_pool_dusk',
        'wooden-construction-in-morocco-comfort-and-insulation' => 'u_carpenter',
        'best-time-to-visit-morocco' => 'u_morocco_kasbah',
        'nature-day-trips-from-marrakech' => 'u_koutoubia',
        'climbing-mount-toubkal' => 'u_hikers',
        'morocco-desert-agafay-zagora-merzouga' => 'u_dunes',
        'world-cup-2030-morocco-tourism' => 'u_stadium',
        'opening-tourist-accommodation-in-morocco' => 'u_hillside_house',
        'a-frame-houses-around-the-world' => 'u_forest_cabin',
        'best-places-for-stargazing' => 'u_milky_way',
        'how-to-choose-a-sustainable-nature-stay' => 'u_boathouse',
        'how-to-invest-in-morocco-from-the-gulf' => 'u_zellige',
        'buying-land-in-morocco-as-a-foreigner' => 'u_field',
        'morocco-taxes-and-profit-transfers-for-foreign-investors' => 'u_signing',
        'world-cup-2030-investing-in-moroccan-tourism' => 'u_site_workers',
        'morocco-investment-incentives-for-tourism-projects' => 'u_planning',
        'riad-apartment-or-cabins-tourism-investment-morocco' => 'forest_path',
    ],

    // gallery collection => file keys (created only while that collection has no items)
    'gallery' => [
        'home' => ['waterside', 'interior', 'golden_hour', 'forest_path', 'lakeside', 'fire_pit', 'autumn'],
        'investment' => ['waterside', 'golden_hour', 'interior', 'lakeside', 'forest_path', 'fire_pit'],
    ],

    // default social sharing image (Settings → SEO) when none is set
    'og_image' => 'waterside',
];
