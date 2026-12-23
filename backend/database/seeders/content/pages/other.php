<?php

/* About, services index, projects index, blog, contact, quote, investment-guide and footer pages. */
$contactCta = (require __DIR__.'/home.php')['contact_cta'];

return [
    'about' => [
        'hero' => [
            'data' => ['image' => null],
            'content' => [
                'en' => ['eyebrow' => 'About A-FRAME DREAM', 'title' => 'Building with nature, at the pace of the land.', 'subtitle' => 'A Marrakech team bringing together architecture, timber construction and landscaping to create places that are warm, durable and at ease in their surroundings.', 'seo_title' => 'About us'],
                'fr' => ['eyebrow' => 'À propos d’A-FRAME DREAM', 'title' => 'Construire avec la nature, au rythme du territoire.', 'subtitle' => 'Une équipe marrakchie qui réunit architecture, construction bois et paysage pour créer des lieux chaleureux, durables et en accord avec leur environnement.', 'seo_title' => 'À propos'],
                'ar' => ['eyebrow' => 'عن A-FRAME DREAM', 'title' => 'نبني مع الطبيعة، على إيقاع المكان.', 'subtitle' => 'فريق مراكشي يجمع بين العمارة والبناء بالخشب وتنسيق الحدائق لابتكار أماكن دافئة ومتينة ومنسجمة مع محيطها.', 'seo_title' => 'من نحن'],
                'es' => ['eyebrow' => 'Sobre A-FRAME DREAM', 'title' => 'Construir con la naturaleza, al ritmo del territorio.', 'subtitle' => 'Un equipo de Marrakech que reúne arquitectura, construcción en madera y paisajismo para crear lugares cálidos, duraderos y en armonía con su entorno.', 'seo_title' => 'Sobre nosotros'],
            ],
        ],
        'story' => [
            'data' => ['image' => null],
            'content' => [
                'en' => ['eyebrow' => 'Our story', 'title' => 'Born from a love of wood and open landscapes.', 'body' => "A-FRAME DREAM was founded in Marrakech with a clear idea: Morocco's landscapes deserve architecture that respects them. Wood offers warmth, precision and lightness; the A-frame offers an iconic, efficient form.\n\nAround this idea we have built a team able to handle a project as a whole — the house, the pool, the garden and the terrace — so that each space is designed together rather than added one after another."],
                'fr' => ['eyebrow' => 'Notre histoire', 'title' => 'Née de l’amour du bois et des grands paysages.', 'body' => "A-FRAME DREAM est née à Marrakech d’une idée claire : les paysages du Maroc méritent une architecture qui les respecte. Le bois apporte chaleur, précision et légèreté ; le A-Frame, une forme iconique et efficace.\n\nAutour de cette idée, nous avons constitué une équipe capable de porter un projet dans sa globalité — la maison, la piscine, le jardin et la terrasse — pour que chaque espace soit pensé ensemble, et non ajouté l’un après l’autre."],
                'ar' => ['eyebrow' => 'قصتنا', 'title' => 'وُلدت من حبّ الخشب والمناظر الطبيعية الرحبة.', 'body' => "تأسّست A-FRAME DREAM في مراكش انطلاقًا من فكرة واضحة: مناظر المغرب الطبيعية تستحق عمارة تحترمها. يمنح الخشب الدفء والدقّة والخفّة، ويمنح شكل A-Frame هيئة أيقونية وفعّالة.\n\nحول هذه الفكرة كوّنّا فريقًا قادرًا على حمل المشروع في شموليته — البيت والمسبح والحديقة والشرفة — حتى يُصمَّم كل فضاء مع غيره، لا أن يُضاف الواحد بعد الآخر."],
                'es' => ['eyebrow' => 'Nuestra historia', 'title' => 'Nacida del amor por la madera y los grandes paisajes.', 'body' => "A-FRAME DREAM nació en Marrakech de una idea clara: los paisajes de Marruecos merecen una arquitectura que los respete. La madera aporta calidez, precisión y ligereza; el A-Frame, una forma icónica y eficiente.\n\nEn torno a esta idea hemos formado un equipo capaz de llevar un proyecto en su conjunto —la casa, la piscina, el jardín y la terraza— para que cada espacio se piense junto a los demás, y no uno tras otro."],
            ],
        ],
        'mission' => [
            'content' => [
                'en' => ['eyebrow' => 'Our mission', 'title' => 'Thoughtful spaces, built to last.', 'body' => 'To design and build wooden houses, cabins and outdoor spaces that combine elegant design, comfort and respect for nature — and to make high-quality timber architecture accessible in Morocco.'],
                'fr' => ['eyebrow' => 'Notre mission', 'title' => 'Des espaces réfléchis, construits pour durer.', 'body' => 'Concevoir et construire des maisons, des cabanes et des espaces extérieurs en bois qui allient design élégant, confort et respect de la nature, et rendre l’architecture bois de qualité accessible au Maroc.'],
                'ar' => ['eyebrow' => 'مهمّتنا', 'title' => 'فضاءات مدروسة، مبنية لتدوم.', 'body' => 'تصميم وبناء منازل وأكواخ وفضاءات خارجية من الخشب تجمع بين التصميم الأنيق والراحة واحترام الطبيعة، وجعل العمارة الخشبية عالية الجودة في متناول الجميع في المغرب.'],
                'es' => ['eyebrow' => 'Nuestra misión', 'title' => 'Espacios pensados, construidos para durar.', 'body' => 'Diseñar y construir casas, cabañas y espacios exteriores de madera que combinen diseño elegante, confort y respeto por la naturaleza, y hacer accesible en Marruecos una arquitectura de madera de calidad.'],
            ],
        ],
        'values' => [
            'content' => [
                'en' => ['eyebrow' => 'Our values', 'title' => 'What guides our work.', 'items' => [
                    ['title' => 'Respect for the site', 'text' => 'We adapt the project to the land, not the land to the project.'],
                    ['title' => 'Honest materials', 'text' => 'Wood, stone, water and plants, chosen for their durability and character.'],
                    ['title' => 'Craftsmanship', 'text' => 'Careful detailing and finishes, from structure to joinery.'],
                    ['title' => 'Transparency', 'text' => 'Clear quotations, clear schedules and regular updates.'],
                ]],
                'fr' => ['eyebrow' => 'Nos valeurs', 'title' => 'Ce qui guide notre travail.', 'items' => [
                    ['title' => 'Le respect du site', 'text' => 'Nous adaptons le projet au terrain, et non le terrain au projet.'],
                    ['title' => 'Des matériaux sincères', 'text' => 'Bois, pierre, eau et végétal, choisis pour leur durabilité et leur caractère.'],
                    ['title' => 'Le savoir-faire', 'text' => 'Des détails et des finitions soignés, de la structure à la menuiserie.'],
                    ['title' => 'La transparence', 'text' => 'Des devis clairs, des plannings clairs et un suivi régulier.'],
                ]],
                'ar' => ['eyebrow' => 'قيمنا', 'title' => 'ما يوجّه عملنا.', 'items' => [
                    ['title' => 'احترام الموقع', 'text' => 'نكيّف المشروع مع الأرض، لا الأرض مع المشروع.'],
                    ['title' => 'مواد صادقة', 'text' => 'خشب وحجر وماء ونباتات، نختارها لمتانتها وطابعها.'],
                    ['title' => 'الإتقان الحرفي', 'text' => 'عناية بالتفاصيل والتشطيبات، من الهيكل إلى النجارة.'],
                    ['title' => 'الشفافية', 'text' => 'عروض أسعار واضحة، وجداول زمنية واضحة، ومتابعة منتظمة.'],
                ]],
                'es' => ['eyebrow' => 'Nuestros valores', 'title' => 'Lo que guía nuestro trabajo.', 'items' => [
                    ['title' => 'Respeto por el lugar', 'text' => 'Adaptamos el proyecto al terreno, y no el terreno al proyecto.'],
                    ['title' => 'Materiales honestos', 'text' => 'Madera, piedra, agua y vegetación, elegidos por su durabilidad y carácter.'],
                    ['title' => 'Oficio', 'text' => 'Detalles y acabados cuidados, de la estructura a la carpintería.'],
                    ['title' => 'Transparencia', 'text' => 'Presupuestos claros, plazos claros y seguimiento regular.'],
                ]],
            ],
        ],
        'team' => [
            'content' => [
                'en' => ['eyebrow' => 'The team', 'title' => 'The people behind A-FRAME DREAM.'],
                'fr' => ['eyebrow' => 'L’équipe', 'title' => 'Les personnes derrière A-FRAME DREAM.'],
                'ar' => ['eyebrow' => 'الفريق', 'title' => 'الأشخاص وراء A-FRAME DREAM.'],
                'es' => ['eyebrow' => 'El equipo', 'title' => 'Las personas detrás de A-FRAME DREAM.'],
            ],
        ],
        'contact_cta' => $contactCta,
    ],

    'services' => [
        'hero' => [
            'data' => ['image' => null],
            'content' => [
                'en' => ['eyebrow' => 'Services', 'title' => 'Wooden architecture and outdoor living, from design to completion.', 'subtitle' => 'Wooden construction, A-frame houses and cabins, swimming pools, solar panels, gardens and outdoor spaces — designed and delivered by one coordinated team.', 'seo_title' => 'Our services', 'seo_description' => 'Wooden construction, A-frame houses and cabins, swimming pools, gardening, landscaping and outdoor living in Marrakech and across Morocco.'],
                'fr' => ['eyebrow' => 'Services', 'title' => 'Architecture bois et vie en extérieur, de la conception à la réalisation.', 'subtitle' => 'Construction bois, maisons et cabanes A-Frame, piscines, panneaux solaires, jardins et espaces extérieurs, conçus et réalisés par une seule équipe coordonnée.', 'seo_title' => 'Nos services', 'seo_description' => 'Construction bois, maisons et cabanes A-Frame, piscines, jardinage, aménagement paysager et extérieur à Marrakech et partout au Maroc.'],
                'ar' => ['eyebrow' => 'الخدمات', 'title' => 'عمارة خشبية وعيش في الهواء الطلق، من التصميم إلى الإنجاز.', 'subtitle' => 'البناء بالخشب، منازل وأكواخ A-Frame، المسابح، الحدائق والمساحات الخارجية، بتصميم وإنجاز فريق واحد منسّق.', 'seo_title' => 'خدماتنا', 'seo_description' => 'البناء بالخشب، منازل وأكواخ A-Frame، المسابح، البستنة وتنسيق الحدائق وتهيئة المساحات الخارجية في مراكش وفي جميع أنحاء المغرب.'],
                'es' => ['eyebrow' => 'Servicios', 'title' => 'Arquitectura de madera y vida al aire libre, del diseño a la obra terminada.', 'subtitle' => 'Construcción en madera, casas y cabañas A-Frame, piscinas, jardines y espacios exteriores, diseñados y realizados por un único equipo coordinado.', 'seo_title' => 'Nuestros servicios', 'seo_description' => 'Construcción en madera, casas y cabañas A-Frame, piscinas, jardinería, paisajismo y espacios exteriores en Marrakech y en todo Marruecos.'],
            ],
        ],
        'contact_cta' => $contactCta,
    ],

    'projects' => [
        'hero' => [
            'data' => ['image' => null],
            'content' => [
                'en' => ['eyebrow' => 'Projects', 'title' => 'Projects rooted in their landscape.', 'subtitle' => 'Our portfolio grows with every project. Contact us to discuss yours.', 'seo_title' => 'Projects'],
                'fr' => ['eyebrow' => 'Réalisations', 'title' => 'Des projets ancrés dans leur paysage.', 'subtitle' => 'Notre portfolio s’enrichit au fil des projets. Contactez-nous pour parler du vôtre.', 'seo_title' => 'Réalisations'],
                'ar' => ['eyebrow' => 'المشاريع', 'title' => 'مشاريع متجذّرة في محيطها.', 'subtitle' => 'يغتني ملف أعمالنا مع كل مشروع. تواصلوا معنا للحديث عن مشروعكم.', 'seo_title' => 'المشاريع'],
                'es' => ['eyebrow' => 'Proyectos', 'title' => 'Proyectos arraigados en su paisaje.', 'subtitle' => 'Nuestro portafolio crece con cada proyecto. Contáctenos para hablar del suyo.', 'seo_title' => 'Proyectos'],
            ],
        ],
        'contact_cta' => $contactCta,
    ],

    'blog' => [
        'hero' => [
            'content' => [
                'en' => ['eyebrow' => 'Journal', 'title' => 'Ideas on travel, wood and outdoor living.', 'subtitle' => 'Travel guides to Morocco and beyond, and insights on wooden architecture, A-frame houses, pools and gardens.', 'seo_title' => 'Blog: Morocco travel, nature stays and A-frame houses'],
                'fr' => ['eyebrow' => 'Journal', 'title' => 'Idées de voyage, de bois et de vie en extérieur.', 'subtitle' => 'Guides de voyage au Maroc et dans le monde, et conseils sur l’architecture bois, les maisons A-Frame, les piscines et les jardins.', 'seo_title' => 'Blog : voyage au Maroc, séjours nature et maisons A-Frame'],
                'ar' => ['eyebrow' => 'المدونة', 'title' => 'أفكار حول السفر والخشب والعيش في الهواء الطلق.', 'subtitle' => 'أدلة سفر في المغرب والعالم، ونصائح حول العمارة الخشبية ومنازل A-Frame والمسابح والحدائق.', 'seo_title' => 'المدونة: السفر في المغرب والإقامة في الطبيعة ومنازل A-Frame'],
                'es' => ['eyebrow' => 'Diario', 'title' => 'Ideas sobre viajes, madera y vida al aire libre.', 'subtitle' => 'Guías de viaje por Marruecos y el mundo, y consejos sobre arquitectura de madera, casas A-Frame, piscinas y jardines.', 'seo_title' => 'Blog: viajes a Marruecos, naturaleza y casas A-Frame'],
            ],
        ],
    ],

    'contact' => [
        'hero' => [
            'content' => [
                'en' => ['eyebrow' => 'Contact', 'title' => 'Let’s talk about your next project.', 'subtitle' => 'Tell us what you would like to build or develop. We will reply to arrange a first conversation.', 'seo_title' => 'Contact us'],
                'fr' => ['eyebrow' => 'Contact', 'title' => 'Parlons de votre prochain projet.', 'subtitle' => 'Dites-nous ce que vous souhaitez construire ou développer. Nous vous répondrons pour organiser un premier échange.', 'seo_title' => 'Contact'],
                'ar' => ['eyebrow' => 'اتصل بنا', 'title' => 'لنتحدّث عن مشروعك القادم.', 'subtitle' => 'أخبرنا بما ترغب في بنائه أو تطويره، وسنردّ عليك لترتيب أول لقاء.', 'seo_title' => 'اتصل بنا'],
                'es' => ['eyebrow' => 'Contacto', 'title' => 'Hablemos de su próximo proyecto.', 'subtitle' => 'Cuéntenos qué desea construir o desarrollar. Le responderemos para organizar una primera conversación.', 'seo_title' => 'Contacto'],
            ],
        ],
        'details' => [
            'content' => [
                'en' => ['title' => 'Our studio', 'body' => 'Visits to our studio in Gueliz are by appointment. You can also reach us by phone, WhatsApp or email.', 'meeting_title' => 'Book a meeting', 'meeting_body' => 'Choose a preferred date and time; we will confirm the appointment by email or WhatsApp.'],
                'fr' => ['title' => 'Notre atelier', 'body' => 'Les visites de notre atelier à Gueliz se font sur rendez-vous. Vous pouvez aussi nous joindre par téléphone, WhatsApp ou e-mail.', 'meeting_title' => 'Prendre rendez-vous', 'meeting_body' => 'Indiquez une date et un horaire souhaités ; nous confirmons le rendez-vous par e-mail ou WhatsApp.'],
                'ar' => ['title' => 'مقرّنا', 'body' => 'تتمّ زيارة مقرّنا في جيليز بموعد مسبق. يمكنكم أيضًا التواصل معنا عبر الهاتف أو واتساب أو البريد الإلكتروني.', 'meeting_title' => 'احجز موعدًا', 'meeting_body' => 'اختر التاريخ والوقت المناسبين، وسنؤكّد الموعد عبر البريد الإلكتروني أو واتساب.'],
                'es' => ['title' => 'Nuestro estudio', 'body' => 'Las visitas a nuestro estudio en Gueliz son con cita previa. También puede contactarnos por teléfono, WhatsApp o correo electrónico.', 'meeting_title' => 'Reservar una reunión', 'meeting_body' => 'Indique la fecha y la hora que prefiera; confirmaremos la cita por correo electrónico o WhatsApp.'],
            ],
        ],
    ],

    'quote' => [
        'hero' => [
            'content' => [
                'en' => ['eyebrow' => 'Request a quote', 'title' => 'Describe your project, we prepare your quote.', 'subtitle' => 'The more details you share — location, surface, budget, timing — the more precise our first proposal will be.', 'seo_title' => 'Request a quote'],
                'fr' => ['eyebrow' => 'Demande de devis', 'title' => 'Décrivez votre projet, nous préparons votre devis.', 'subtitle' => 'Plus vous partagez de détails — lieu, surface, budget, délais —, plus notre première proposition sera précise.', 'seo_title' => 'Demande de devis'],
                'ar' => ['eyebrow' => 'طلب عرض سعر', 'title' => 'صف مشروعك، ونحن نعدّ عرض السعر.', 'subtitle' => 'كلما شاركت تفاصيل أكثر — الموقع والمساحة والميزانية والآجال — كان اقتراحنا الأول أدقّ.', 'seo_title' => 'طلب عرض سعر'],
                'es' => ['eyebrow' => 'Solicitar presupuesto', 'title' => 'Describa su proyecto, nosotros preparamos su presupuesto.', 'subtitle' => 'Cuantos más detalles comparta —ubicación, superficie, presupuesto, plazos—, más precisa será nuestra primera propuesta.', 'seo_title' => 'Solicitar presupuesto'],
            ],
        ],
    ],

    'guide' => [
        'hero' => [
            'content' => [
                'en' => ['eyebrow' => 'Investment guide', 'title' => 'Download the A-FRAME DREAM investment guide.', 'subtitle' => 'Complete the form to receive the guide immediately. It is informative and does not constitute a financial offer.', 'body' => "Inside the guide:\n\n- The A-frame concept and construction approach\n- The project location between Marrakech and Essaouira (RN8)\n- Tourism market context in Morocco\n- The investment process, step by step\n- How to request the detailed investment study", 'seo_title' => 'Investment guide'],
                'fr' => ['eyebrow' => 'Guide investisseur', 'title' => 'Téléchargez le guide investisseur A-FRAME DREAM.', 'subtitle' => 'Remplissez le formulaire pour recevoir le guide immédiatement. Il est informatif et ne constitue pas une offre financière.', 'body' => "Dans le guide :\n\n- Le concept A-Frame et notre approche constructive\n- La localisation du projet entre Marrakech et Essaouira (RN8)\n- Le contexte du marché touristique au Maroc\n- Le processus d’investissement, étape par étape\n- Comment demander l’étude d’investissement détaillée", 'seo_title' => 'Guide investisseur'],
                'ar' => ['eyebrow' => 'دليل الاستثمار', 'title' => 'حمّل دليل الاستثمار الخاص بـ A-FRAME DREAM.', 'subtitle' => 'املأ الاستمارة لتتوصّل بالدليل فورًا. الدليل إخباري ولا يشكّل عرضًا ماليًا.', 'body' => "يتضمّن الدليل:\n\n- مفهوم A-Frame ومنهجنا في البناء\n- موقع المشروع بين مراكش والصويرة (RN8)\n- سياق سوق السياحة في المغرب\n- مسار الاستثمار خطوة بخطوة\n- كيفية طلب دراسة الاستثمار المفصّلة", 'seo_title' => 'دليل الاستثمار'],
                'es' => ['eyebrow' => 'Guía de inversión', 'title' => 'Descargue la guía de inversión de A-FRAME DREAM.', 'subtitle' => 'Complete el formulario para recibir la guía al instante. Es informativa y no constituye una oferta financiera.', 'body' => "En la guía:\n\n- El concepto A-Frame y nuestro enfoque constructivo\n- La ubicación del proyecto entre Marrakech y Esauira (RN8)\n- El contexto del mercado turístico en Marruecos\n- El proceso de inversión, paso a paso\n- Cómo solicitar el estudio de inversión detallado", 'seo_title' => 'Guía de inversión'],
            ],
        ],
        'success' => [
            'content' => [
                'en' => ['title' => 'Thank you — your guide is ready.', 'body' => 'Your download link is personal and temporary. If you asked us to, we have also sent it to your email address. Our investment team will contact you shortly.', 'cta_primary' => 'Download the guide', 'unavailable' => 'The guide is being updated. We have registered your request and will send it to you by email as soon as it is available.'],
                'fr' => ['title' => 'Merci, votre guide est prêt.', 'body' => 'Votre lien de téléchargement est personnel et temporaire. Si vous l’avez demandé, nous vous l’avons également envoyé par e-mail. Notre équipe investissement vous contactera prochainement.', 'cta_primary' => 'Télécharger le guide', 'unavailable' => 'Le guide est en cours de mise à jour. Votre demande est bien enregistrée : nous vous l’enverrons par e-mail dès qu’il sera disponible.'],
                'ar' => ['title' => 'شكرًا لك، دليلك جاهز.', 'body' => 'رابط التحميل شخصي ومؤقّت. وإذا طلبت ذلك، فقد أرسلناه أيضًا إلى بريدك الإلكتروني. سيتواصل معك فريق الاستثمار قريبًا.', 'cta_primary' => 'حمّل الدليل', 'unavailable' => 'الدليل قيد التحديث. تمّ تسجيل طلبك، وسنرسله إليك عبر البريد الإلكتروني فور توفّره.'],
                'es' => ['title' => 'Gracias, su guía está lista.', 'body' => 'Su enlace de descarga es personal y temporal. Si lo ha solicitado, también se lo hemos enviado por correo electrónico. Nuestro equipo de inversión se pondrá en contacto con usted en breve.', 'cta_primary' => 'Descargar la guía', 'unavailable' => 'La guía se está actualizando. Hemos registrado su solicitud y se la enviaremos por correo electrónico en cuanto esté disponible.'],
            ],
        ],
    ],

    'footer' => [
        'brand' => [
            'content' => [
                'en' => ['body' => 'Thoughtfully designed wooden spaces, inspired by nature and built for living.', 'legal' => 'Market data shown on this website are official national statistics and do not prejudge the results of any particular investment.'],
                'fr' => ['body' => 'Des espaces en bois pensés avec soin, inspirés par la nature et construits pour être vécus.', 'legal' => 'Les données de marché présentées sur ce site sont des statistiques officielles nationales et ne préjugent pas des résultats d’un investissement particulier.'],
                'ar' => ['body' => 'فضاءات خشبية مصمّمة بعناية، مستوحاة من الطبيعة ومبنية لتُعاش.', 'legal' => 'بيانات السوق المعروضة على هذا الموقع إحصاءات وطنية رسمية ولا تحكم مسبقًا على نتائج أي استثمار بعينه.'],
                'es' => ['body' => 'Espacios de madera diseñados con cuidado, inspirados en la naturaleza y construidos para ser vividos.', 'legal' => 'Los datos de mercado que se muestran en este sitio son estadísticas oficiales nacionales y no prejuzgan los resultados de ninguna inversión concreta.'],
            ],
        ],
    ],
];
