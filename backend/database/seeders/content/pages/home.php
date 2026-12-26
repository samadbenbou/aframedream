<?php

/*
 * Home page sections. Link fields in `data` hold page keys (services, investment, contact, quote, guide, about,
 * projects, blog) that the frontend maps to localized URLs, or special values: whatsapp, phone, email.
 */
return [
    'hero' => [
        'data' => [
            'image' => null, // static fallback image for the 3D scene (reduced motion / no WebGL)
            'cta_primary_link' => 'services',
            'cta_secondary_link' => 'investment',
            'cta_tertiary_link' => 'contact',
        ],
        'content' => [
            'en' => [
                'eyebrow' => 'Architecture · Wooden Construction · Outdoor Living',
                'title' => 'Design Your Escape.',
                'subtitle' => 'Thoughtfully designed wooden spaces, inspired by nature and built for living.',
                'cta_primary' => 'Explore Our Services',
                'cta_secondary' => 'Discover Investment Opportunities',
                'cta_tertiary' => 'Contact Our Team',
                'scroll_hint' => 'Scroll to build',
                'seo_title' => 'A-FRAME DREAM — Wooden Construction, A-Frame Houses & Outdoor Living in Marrakech',
                'seo_description' => 'Wooden construction, A-frame houses and cabins, swimming pools, gardens and outdoor living in Morocco, designed and built from Marrakech.',
                'items' => [
                    ['title' => 'The site', 'text' => 'Reading the land, the light and the landscape.'],
                    ['title' => 'Foundations', 'text' => 'A precise, lightweight base anchored to the ground.'],
                    ['title' => 'Timber frame', 'text' => 'The structural frame rises, piece by piece.'],
                    ['title' => 'The A-frame', 'text' => 'Triangular rafters draw the signature silhouette.'],
                    ['title' => 'Walls & insulation', 'text' => 'Insulated wooden panels close the envelope.'],
                    ['title' => 'Openings', 'text' => 'Glazing and doors frame the view.'],
                    ['title' => 'Finishes', 'text' => 'Natural materials, warm textures, lasting details.'],
                    ['title' => 'Landscape', 'text' => 'Gardens, decks and water settle the house in its site.'],
                    ['title' => 'Your escape', 'text' => 'A place designed for living, inspired by nature.'],
                ],
            ],
            'fr' => [
                'eyebrow' => 'Architecture · Construction bois · Art de vivre en extérieur',
                'title' => 'Dessinez votre refuge.',
                'subtitle' => 'Des espaces en bois pensés avec soin, inspirés par la nature et construits pour être vécus.',
                'cta_primary' => 'Découvrir nos services',
                'cta_secondary' => 'Découvrir les opportunités d’investissement',
                'cta_tertiary' => 'Contacter notre équipe',
                'scroll_hint' => 'Faites défiler pour construire',
                'seo_title' => 'A-FRAME DREAM — Construction bois, maisons A-Frame et aménagement extérieur à Marrakech',
                'seo_description' => 'Construction bois, maisons et cabanes A-Frame, piscines, jardins et aménagements extérieurs au Maroc, conçus et réalisés depuis Marrakech.',
                'items' => [
                    ['title' => 'Le site', 'text' => 'Lire le terrain, la lumière et le paysage.'],
                    ['title' => 'Les fondations', 'text' => 'Une base précise et légère, ancrée dans le sol.'],
                    ['title' => 'L’ossature bois', 'text' => 'La structure s’élève, pièce après pièce.'],
                    ['title' => 'Le A-Frame', 'text' => 'Les chevrons triangulaires dessinent la silhouette.'],
                    ['title' => 'Murs & isolation', 'text' => 'Des panneaux bois isolés referment l’enveloppe.'],
                    ['title' => 'Ouvertures', 'text' => 'Vitrages et portes cadrent le paysage.'],
                    ['title' => 'Finitions', 'text' => 'Matériaux naturels, textures chaleureuses, détails durables.'],
                    ['title' => 'Paysage', 'text' => 'Jardins, terrasses et eau installent la maison dans son site.'],
                    ['title' => 'Votre refuge', 'text' => 'Un lieu pensé pour être vécu, inspiré par la nature.'],
                ],
            ],
            'ar' => [
                'eyebrow' => 'العمارة · البناء بالخشب · فن العيش في الهواء الطلق',
                'title' => 'صمّم ملاذك.',
                'subtitle' => 'فضاءات خشبية مصمّمة بعناية، مستوحاة من الطبيعة ومبنية لتُعاش.',
                'cta_primary' => 'اكتشف خدماتنا',
                'cta_secondary' => 'اكتشف فرص الاستثمار',
                'cta_tertiary' => 'تواصل مع فريقنا',
                'scroll_hint' => 'مرّر لمتابعة البناء',
                'seo_title' => 'A-FRAME DREAM — البناء بالخشب ومنازل A-Frame وتهيئة المساحات الخارجية في مراكش',
                'seo_description' => 'البناء بالخشب، منازل وأكواخ A-Frame، المسابح، الحدائق وتهيئة المساحات الخارجية في المغرب، بتصميم وإنجاز من مراكش.',
                'items' => [
                    ['title' => 'الموقع', 'text' => 'قراءة الأرض والضوء والمشهد الطبيعي.'],
                    ['title' => 'الأساسات', 'text' => 'قاعدة دقيقة وخفيفة مثبّتة في الأرض.'],
                    ['title' => 'الهيكل الخشبي', 'text' => 'ترتفع البنية قطعةً بعد قطعة.'],
                    ['title' => 'شكل A-Frame', 'text' => 'العوارض المثلثة ترسم الصورة المميّزة.'],
                    ['title' => 'الجدران والعزل', 'text' => 'ألواح خشبية معزولة تُغلق الغلاف.'],
                    ['title' => 'الفتحات', 'text' => 'النوافذ والأبواب تؤطّر المنظر.'],
                    ['title' => 'التشطيبات', 'text' => 'مواد طبيعية وملمس دافئ وتفاصيل تدوم.'],
                    ['title' => 'المشهد الطبيعي', 'text' => 'الحدائق والشرفات والماء تُدمج البيت في محيطه.'],
                    ['title' => 'ملاذك', 'text' => 'مكان صُمّم ليُعاش، مستوحى من الطبيعة.'],
                ],
            ],
            'es' => [
                'eyebrow' => 'Arquitectura · Construcción en madera · Vida al aire libre',
                'title' => 'Diseña tu refugio.',
                'subtitle' => 'Espacios de madera diseñados con cuidado, inspirados en la naturaleza y construidos para ser vividos.',
                'cta_primary' => 'Descubrir nuestros servicios',
                'cta_secondary' => 'Descubrir oportunidades de inversión',
                'cta_tertiary' => 'Contactar con nuestro equipo',
                'scroll_hint' => 'Desplácese para construir',
                'seo_title' => 'A-FRAME DREAM — Construcción en madera, casas A-Frame y espacios exteriores en Marrakech',
                'seo_description' => 'Construcción en madera, casas y cabañas A-Frame, piscinas, jardines y espacios exteriores en Marruecos, diseñados y construidos desde Marrakech.',
                'items' => [
                    ['title' => 'El terreno', 'text' => 'Leer el lugar, la luz y el paisaje.'],
                    ['title' => 'Cimentación', 'text' => 'Una base precisa y ligera, anclada al suelo.'],
                    ['title' => 'Estructura de madera', 'text' => 'La estructura se eleva, pieza a pieza.'],
                    ['title' => 'El A-Frame', 'text' => 'Los pares triangulares dibujan la silueta.'],
                    ['title' => 'Muros y aislamiento', 'text' => 'Paneles de madera aislados cierran la envolvente.'],
                    ['title' => 'Aberturas', 'text' => 'Ventanales y puertas enmarcan el paisaje.'],
                    ['title' => 'Acabados', 'text' => 'Materiales naturales, texturas cálidas, detalles duraderos.'],
                    ['title' => 'Paisaje', 'text' => 'Jardines, terrazas y agua integran la casa en su entorno.'],
                    ['title' => 'Tu refugio', 'text' => 'Un lugar pensado para vivir, inspirado en la naturaleza.'],
                ],
            ],
        ],
    ],

    'paths' => [
        'content' => [
            'en' => [
                'eyebrow' => 'Two ways forward',
                'title' => 'Build your own, or invest in ours.',
                'items' => [
                    ['title' => 'An A-frame on your land', 'text' => 'Do you have a farm or a plot? Choose a size from 6 × 6 m to 12 × 12 m, add your options and get a quote.'],
                    ['title' => 'Invest in our rental A-frames', 'text' => 'We build our own cabins, funded with investors, to rent them to travellers. Visit them in 3D and talk it through with us.'],
                ],
                'cta_primary' => 'Choose my cabin',
                'cta_secondary' => 'Discover the investment',
            ],
            'fr' => [
                'eyebrow' => 'Deux façons d’avancer',
                'title' => 'Construire le vôtre, ou investir dans les nôtres.',
                'items' => [
                    ['title' => 'Un A-Frame sur votre terrain', 'text' => 'Vous avez une ferme ou un terrain ? Choisissez une taille, de 6 × 6 m à 12 × 12 m, ajoutez vos options et recevez un devis.'],
                    ['title' => 'Investir dans nos A-Frames locatifs', 'text' => 'Nous construisons nos propres cabanes, financées avec des investisseurs, pour les louer à des voyageurs. Visitez-les en 3D et parlez-en avec nous.'],
                ],
                'cta_primary' => 'Choisir ma cabane',
                'cta_secondary' => 'Découvrir l’investissement',
            ],
            'ar' => [
                'eyebrow' => 'طريقتان للبدء',
                'title' => 'ابنِ منزلك الخاص، أو استثمر في منازلنا.',
                'items' => [
                    ['title' => 'منزل A-Frame على أرضك', 'text' => 'لديك ضيعة أو قطعة أرض؟ اختر المقاس، من 6 × 6 م إلى 12 × 12 م، وأضف الخيارات التي تريدها واحصل على عرض أسعار.'],
                    ['title' => 'استثمر في منازلنا المعدّة للتأجير', 'text' => 'نبني منازلنا الخاصة بتمويل مشترك مع مستثمرين لكرائها للمسافرين. زُرها بتقنية ثلاثية الأبعاد وتحدّث معنا.'],
                ],
                'cta_primary' => 'اختيار منزلي',
                'cta_secondary' => 'اكتشاف الاستثمار',
            ],
            'es' => [
                'eyebrow' => 'Dos maneras de avanzar',
                'title' => 'Construya la suya o invierta en las nuestras.',
                'items' => [
                    ['title' => 'Una A-Frame en su terreno', 'text' => '¿Tiene una finca o un terreno? Elija un tamaño, de 6 × 6 m a 12 × 12 m, añada sus opciones y reciba un presupuesto.'],
                    ['title' => 'Invertir en nuestras A-Frame de alquiler', 'text' => 'Construimos nuestras propias cabañas, financiadas con inversores, para alquilarlas a viajeros. Visítelas en 3D y hable con nosotros.'],
                ],
                'cta_primary' => 'Elegir mi cabaña',
                'cta_secondary' => 'Descubrir la inversión',
            ],
        ],
    ],

    'intro' => [
        'content' => [
            'en' => [
                'eyebrow' => 'A-FRAME DREAM',
                'title' => 'Architecture that begins with the landscape.',
                'body' => 'We design and build wooden spaces that feel at home in nature — from A-frame cabins and timber houses to pools, gardens and terraces. Every project starts with the site, its light and its climate, and ends with a place that is calm, durable and genuinely pleasant to live in.',
            ],
            'fr' => [
                'eyebrow' => 'A-FRAME DREAM',
                'title' => 'Une architecture qui commence par le paysage.',
                'body' => 'Nous concevons et réalisons des espaces en bois qui trouvent naturellement leur place dans la nature : cabanes A-Frame, maisons à ossature bois, piscines, jardins et terrasses. Chaque projet part du site, de sa lumière et de son climat, pour aboutir à un lieu calme, durable et réellement agréable à vivre.',
            ],
            'ar' => [
                'eyebrow' => 'A-FRAME DREAM',
                'title' => 'عمارة تبدأ من المشهد الطبيعي.',
                'body' => 'نصمّم وننجز فضاءات خشبية تنسجم مع الطبيعة: أكواخ A-Frame، منازل بهيكل خشبي، مسابح، حدائق وشرفات. ينطلق كل مشروع من الموقع وضوئه ومناخه، ليصل إلى مكان هادئ ومتين ومريح للعيش حقًا.',
            ],
            'es' => [
                'eyebrow' => 'A-FRAME DREAM',
                'title' => 'Una arquitectura que empieza por el paisaje.',
                'body' => 'Diseñamos y construimos espacios de madera que encuentran su lugar en la naturaleza: cabañas A-Frame, casas con estructura de madera, piscinas, jardines y terrazas. Cada proyecto parte del terreno, de su luz y de su clima, para llegar a un lugar sereno, duradero y verdaderamente agradable de vivir.',
            ],
        ],
    ],

    'about' => [
        'data' => ['image' => null, 'cta_primary_link' => 'about'],
        'content' => [
            'en' => [
                'eyebrow' => 'About us',
                'title' => 'A Marrakech studio for wood, water and gardens.',
                'body' => "A-FRAME DREAM brings together design, construction and landscaping under one roof. Based in Gueliz, Marrakech, we accompany private clients, hospitality projects and landowners from the first sketch to the finished space.\n\nOur conviction is simple: well-designed wooden architecture, carefully placed in its landscape, creates places that are comfortable in every season and that age gracefully.",
                'cta_primary' => 'Discover our approach',
            ],
            'fr' => [
                'eyebrow' => 'À propos',
                'title' => 'Un atelier marrakchi du bois, de l’eau et des jardins.',
                'body' => "A-FRAME DREAM réunit conception, construction et aménagement paysager au sein d’une même équipe. Installés à Gueliz, à Marrakech, nous accompagnons particuliers, projets d’hospitalité et propriétaires fonciers, de la première esquisse jusqu’à l’espace achevé.\n\nNotre conviction est simple : une architecture bois bien dessinée, soigneusement implantée dans son paysage, crée des lieux confortables en toute saison et qui vieillissent avec élégance.",
                'cta_primary' => 'Découvrir notre approche',
            ],
            'ar' => [
                'eyebrow' => 'من نحن',
                'title' => 'استوديو مراكشي للخشب والماء والحدائق.',
                'body' => "تجمع A-FRAME DREAM بين التصميم والبناء وتنسيق الحدائق ضمن فريق واحد. من مقرّنا في جيليز بمراكش، نرافق الخواص ومشاريع الضيافة وملّاك الأراضي من الرسم الأول إلى الفضاء المكتمل.\n\nقناعتنا بسيطة: عمارة خشبية مدروسة التصميم، موضوعة بعناية في محيطها الطبيعي، تصنع أماكن مريحة في كل الفصول وتتقدّم في العمر بأناقة.",
                'cta_primary' => 'اكتشف منهجنا',
            ],
            'es' => [
                'eyebrow' => 'Sobre nosotros',
                'title' => 'Un estudio de Marrakech dedicado a la madera, el agua y los jardines.',
                'body' => "A-FRAME DREAM reúne diseño, construcción y paisajismo en un mismo equipo. Desde Gueliz, en Marrakech, acompañamos a particulares, proyectos de hospitalidad y propietarios de terrenos desde el primer boceto hasta el espacio terminado.\n\nNuestra convicción es sencilla: una arquitectura de madera bien diseñada y cuidadosamente integrada en su paisaje crea lugares confortables en cualquier estación y que envejecen con elegancia.",
                'cta_primary' => 'Descubrir nuestro enfoque',
            ],
        ],
    ],

    'services' => [
        'data' => ['cta_primary_link' => 'services'],
        'content' => [
            'en' => ['eyebrow' => 'Our services', 'title' => 'From the timber frame to the garden.', 'subtitle' => 'Six complementary areas of expertise, coordinated by a single team.', 'cta_primary' => 'All services'],
            'fr' => ['eyebrow' => 'Nos services', 'title' => 'De l’ossature bois au jardin.', 'subtitle' => 'Six expertises complémentaires, coordonnées par une seule équipe.', 'cta_primary' => 'Tous nos services'],
            'ar' => ['eyebrow' => 'خدماتنا', 'title' => 'من الهيكل الخشبي إلى الحديقة.', 'subtitle' => 'ست خبرات متكاملة ينسّقها فريق واحد.', 'cta_primary' => 'جميع الخدمات'],
            'es' => ['eyebrow' => 'Nuestros servicios', 'title' => 'De la estructura de madera al jardín.', 'subtitle' => 'Seis especialidades complementarias, coordinadas por un único equipo.', 'cta_primary' => 'Todos los servicios'],
        ],
    ],

    'projects' => [
        'data' => ['cta_primary_link' => 'projects'],
        'content' => [
            'en' => ['eyebrow' => 'Projects', 'title' => 'Projects rooted in their landscape.', 'subtitle' => 'Our portfolio grows with each project. Discover the flagship A-frame retreat we are developing between Marrakech and Essaouira.', 'cta_primary' => 'View projects'],
            'fr' => ['eyebrow' => 'Réalisations', 'title' => 'Des projets ancrés dans leur paysage.', 'subtitle' => 'Notre portfolio s’enrichit au fil des projets. Découvrez le refuge A-Frame que nous développons entre Marrakech et Essaouira.', 'cta_primary' => 'Voir les projets'],
            'ar' => ['eyebrow' => 'المشاريع', 'title' => 'مشاريع متجذّرة في محيطها.', 'subtitle' => 'يغتني ملف أعمالنا مع كل مشروع. اكتشفوا ملاذ A-Frame الذي نطوّره بين مراكش والصويرة.', 'cta_primary' => 'عرض المشاريع'],
            'es' => ['eyebrow' => 'Proyectos', 'title' => 'Proyectos arraigados en su paisaje.', 'subtitle' => 'Nuestro portafolio crece con cada proyecto. Descubra el refugio A-Frame que desarrollamos entre Marrakech y Esauira.', 'cta_primary' => 'Ver proyectos'],
        ],
    ],

    'why' => [
        'content' => [
            'en' => ['eyebrow' => 'Why A-FRAME DREAM', 'title' => 'One team, one vision, from design to delivery.', 'subtitle' => 'We combine architectural design, timber construction and landscaping, so every element of your project speaks the same language.'],
            'fr' => ['eyebrow' => 'Pourquoi A-FRAME DREAM', 'title' => 'Une équipe, une vision, de la conception à la livraison.', 'subtitle' => 'Nous réunissons conception architecturale, construction bois et paysage, pour que chaque élément de votre projet parle le même langage.'],
            'ar' => ['eyebrow' => 'لماذا A-FRAME DREAM', 'title' => 'فريق واحد ورؤية واحدة، من التصميم إلى التسليم.', 'subtitle' => 'نجمع بين التصميم المعماري والبناء بالخشب وتنسيق الحدائق، لتتحدّث كل عناصر مشروعك اللغة نفسها.'],
            'es' => ['eyebrow' => 'Por qué A-FRAME DREAM', 'title' => 'Un equipo, una visión, del diseño a la entrega.', 'subtitle' => 'Reunimos diseño arquitectónico, construcción en madera y paisajismo, para que cada elemento de su proyecto hable el mismo lenguaje.'],
        ],
    ],

    'approach' => [
        'content' => [
            'en' => ['eyebrow' => 'Our construction approach', 'title' => 'From an idea to a place to live.', 'subtitle' => 'A clear, collaborative process — so you always know what comes next.'],
            'fr' => ['eyebrow' => 'Notre méthode', 'title' => 'De l’idée au lieu de vie.', 'subtitle' => 'Un processus clair et collaboratif, pour savoir à chaque étape ce qui vient ensuite.'],
            'ar' => ['eyebrow' => 'منهجنا في البناء', 'title' => 'من الفكرة إلى مكان للعيش.', 'subtitle' => 'مسار واضح وتشاركي، لتعرف دائمًا ما هي الخطوة التالية.'],
            'es' => ['eyebrow' => 'Nuestro método', 'title' => 'De la idea al lugar para vivir.', 'subtitle' => 'Un proceso claro y colaborativo, para saber en cada etapa qué viene después.'],
        ],
    ],

    'investment' => [
        'data' => ['image' => null, 'cta_primary_link' => 'investment', 'cta_secondary_link' => 'guide'],
        'content' => [
            'en' => [
                'eyebrow' => 'Investment opportunity',
                'title' => 'A-frame nature retreats between Marrakech and Essaouira.',
                'body' => 'We are developing modern A-frame wooden houses for nature-inspired tourism accommodation along the RN8, between Marrakech and Essaouira. Discover the concept, the market context and how to take part.',
                'cta_primary' => 'Discover the opportunity',
                'cta_secondary' => 'Download the investment guide',
            ],
            'fr' => [
                'eyebrow' => 'Opportunité d’investissement',
                'title' => 'Des refuges A-Frame en pleine nature, entre Marrakech et Essaouira.',
                'body' => 'Nous développons des maisons en bois A-Frame modernes, dédiées à l’hébergement touristique nature, le long de la RN8 entre Marrakech et Essaouira. Découvrez le concept, le contexte du marché et les modalités pour y participer.',
                'cta_primary' => 'Découvrir l’opportunité',
                'cta_secondary' => 'Télécharger le guide investisseur',
            ],
            'ar' => [
                'eyebrow' => 'فرصة استثمارية',
                'title' => 'ملاذات A-Frame في قلب الطبيعة بين مراكش والصويرة.',
                'body' => 'نطوّر منازل خشبية حديثة بتصميم A-Frame مخصّصة للإيواء السياحي في الطبيعة، على طول الطريق الوطنية RN8 بين مراكش والصويرة. اكتشفوا المفهوم وسياق السوق وكيفية المشاركة.',
                'cta_primary' => 'اكتشف الفرصة',
                'cta_secondary' => 'حمّل دليل الاستثمار',
            ],
            'es' => [
                'eyebrow' => 'Oportunidad de inversión',
                'title' => 'Refugios A-Frame en plena naturaleza, entre Marrakech y Esauira.',
                'body' => 'Desarrollamos casas de madera A-Frame modernas para alojamiento turístico en la naturaleza, a lo largo de la RN8 entre Marrakech y Esauira. Descubra el concepto, el contexto del mercado y cómo participar.',
                'cta_primary' => 'Descubrir la oportunidad',
                'cta_secondary' => 'Descargar la guía del inversor',
            ],
        ],
    ],

    'gallery' => [
        'content' => [
            'en' => ['eyebrow' => 'Gallery', 'title' => 'Materials, light and landscape.', 'subtitle' => 'Concept visuals of the A-frame homes and outdoor spaces we design — photographs of our sites will join them as projects are completed.'],
            'fr' => ['eyebrow' => 'Galerie', 'title' => 'Matières, lumière et paysage.', 'subtitle' => 'Des visuels d’ambiance des maisons A-Frame et des espaces extérieurs que nous concevons — les photos de nos chantiers les rejoindront au fil des réalisations.'],
            'ar' => ['eyebrow' => 'معرض الصور', 'title' => 'مواد وضوء ومشهد طبيعي.', 'subtitle' => 'صور توضيحية لمنازل A-Frame والفضاءات الخارجية التي نصمّمها، وستنضاف إليها صور أوراشنا مع إنجاز المشاريع.'],
            'es' => ['eyebrow' => 'Galería', 'title' => 'Materiales, luz y paisaje.', 'subtitle' => 'Imágenes conceptuales de las casas A-Frame y los espacios exteriores que diseñamos; las fotos de nuestras obras se sumarán a medida que se completen los proyectos.'],
        ],
    ],

    'blog' => [
        'data' => ['cta_primary_link' => 'blog'],
        'content' => [
            'en' => ['eyebrow' => 'Journal', 'title' => 'Ideas on wood, water and outdoor living.', 'cta_primary' => 'All articles'],
            'fr' => ['eyebrow' => 'Journal', 'title' => 'Idées sur le bois, l’eau et la vie en extérieur.', 'cta_primary' => 'Tous les articles'],
            'ar' => ['eyebrow' => 'المدونة', 'title' => 'أفكار حول الخشب والماء والعيش في الهواء الطلق.', 'cta_primary' => 'جميع المقالات'],
            'es' => ['eyebrow' => 'Diario', 'title' => 'Ideas sobre madera, agua y vida al aire libre.', 'cta_primary' => 'Todos los artículos'],
        ],
    ],

    'faq' => [
        'content' => [
            'en' => ['eyebrow' => 'FAQ', 'title' => 'Frequently asked questions'],
            'fr' => ['eyebrow' => 'FAQ', 'title' => 'Questions fréquentes'],
            'ar' => ['eyebrow' => 'الأسئلة الشائعة', 'title' => 'أسئلة متكرّرة'],
            'es' => ['eyebrow' => 'FAQ', 'title' => 'Preguntas frecuentes'],
        ],
    ],

    'contact_cta' => [
        'data' => ['cta_primary_link' => 'quote', 'cta_secondary_link' => 'whatsapp', 'cta_tertiary_link' => 'phone'],
        'content' => [
            'en' => ['eyebrow' => 'Let’s talk', 'title' => 'Tell us about your project.', 'body' => 'A house, a cabin, a pool or a garden: share your idea and we will get back to you to arrange a first conversation.', 'cta_primary' => 'Request a Quote', 'cta_secondary' => 'WhatsApp Us', 'cta_tertiary' => 'Call Us'],
            'fr' => ['eyebrow' => 'Parlons-en', 'title' => 'Parlez-nous de votre projet.', 'body' => 'Une maison, une cabane, une piscine ou un jardin : partagez votre idée, nous revenons vers vous pour organiser un premier échange.', 'cta_primary' => 'Demander un devis', 'cta_secondary' => 'Nous écrire sur WhatsApp', 'cta_tertiary' => 'Nous appeler'],
            'ar' => ['eyebrow' => 'لنتحدّث', 'title' => 'حدّثنا عن مشروعك.', 'body' => 'منزل أو كوخ أو مسبح أو حديقة: شاركنا فكرتك وسنعود إليك لترتيب أول لقاء.', 'cta_primary' => 'اطلب عرض سعر', 'cta_secondary' => 'راسلنا عبر واتساب', 'cta_tertiary' => 'اتصل بنا'],
            'es' => ['eyebrow' => 'Hablemos', 'title' => 'Cuéntenos su proyecto.', 'body' => 'Una casa, una cabaña, una piscina o un jardín: comparta su idea y le responderemos para organizar una primera conversación.', 'cta_primary' => 'Solicitar presupuesto', 'cta_secondary' => 'Escríbanos por WhatsApp', 'cta_tertiary' => 'Llámenos'],
        ],
    ],
];
