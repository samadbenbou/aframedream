<?php

/* Blog: categories + evergreen articles (no invented figures, clients or projects). */
return [
    'categories' => [
        'architecture' => [
            'slug' => ['fr' => 'architecture', 'ar' => 'architecture', 'en' => 'architecture', 'es' => 'arquitectura'],
            'name' => ['fr' => 'Architecture', 'ar' => 'الهندسة المعمارية', 'en' => 'Architecture', 'es' => 'Arquitectura'],
        ],
        'outdoor-living' => [
            'slug' => ['fr' => 'vie-exterieure', 'ar' => 'outdoor-living', 'en' => 'outdoor-living', 'es' => 'vida-exterior'],
            'name' => ['fr' => 'Vie en extérieur', 'ar' => 'العيش في الهواء الطلق', 'en' => 'Outdoor Living', 'es' => 'Vida al aire libre'],
        ],
        'investment' => [
            'slug' => ['fr' => 'investissement', 'ar' => 'investment', 'en' => 'investment', 'es' => 'inversion'],
            'name' => ['fr' => 'Investissement', 'ar' => 'الاستثمار', 'en' => 'Investment', 'es' => 'Inversión'],
        ],
        'morocco-travel' => [
            'slug' => ['fr' => 'voyager-au-maroc', 'ar' => 'travel-in-morocco', 'en' => 'travel-in-morocco', 'es' => 'viajar-a-marruecos'],
            'name' => ['fr' => 'Voyager au Maroc', 'ar' => 'السفر في المغرب', 'en' => 'Travel in Morocco', 'es' => 'Viajar a Marruecos'],
        ],
        'world-travel' => [
            'slug' => ['fr' => 'voyages-dans-le-monde', 'ar' => 'world-travel', 'en' => 'world-travel', 'es' => 'viajes-por-el-mundo'],
            'name' => ['fr' => 'Voyages dans le monde', 'ar' => 'السفر حول العالم', 'en' => 'World travel', 'es' => 'Viajes por el mundo'],
        ],
    ],

    'posts' => [
        [
            'category' => 'architecture',
            'published_at' => '2026-12-01 09:00',
            'reading_minutes' => 4,
            'slug' => [
                'fr' => 'qu-est-ce-qu-une-maison-a-frame',
                'ar' => 'what-is-an-a-frame-house',
                'en' => 'what-is-an-a-frame-house',
                'es' => 'que-es-una-casa-a-frame',
            ],
            'title' => [
                'fr' => 'Qu’est-ce qu’une maison A-Frame ?',
                'ar' => 'ما هو منزل A-Frame؟',
                'en' => 'What is an A-frame house?',
                'es' => '¿Qué es una casa A-Frame?',
            ],
            'excerpt' => [
                'fr' => 'Origines, principes constructifs et atouts d’une architecture iconique, et pourquoi elle se prête si bien aux paysages marocains.',
                'ar' => 'الأصول ومبادئ البناء ومزايا هندسة معمارية أيقونية، ولماذا تلائم المشاهد الطبيعية المغربية بشكل جيد.',
                'en' => 'The origins, building principles and strengths of an iconic architecture — and why it suits Moroccan landscapes so well.',
                'es' => 'Orígenes, principios constructivos y ventajas de una arquitectura icónica, y por qué encaja tan bien en los paisajes marroquíes.',
            ],
            'body' => [
                'fr' => "Une maison A-Frame se reconnaît au premier coup d’œil : deux pans de toiture très inclinés se rejoignent au faîtage et descendent presque jusqu’au sol, dessinant la lettre « A ». Le toit devient à la fois couverture et murs.\n\n## Une forme née de la simplicité\n\nCe type de construction s’est popularisé au milieu du XXᵉ siècle pour les maisons de vacances : peu de pièces de structure, une mise en œuvre rapide et une silhouette forte. Le principe reste d’actualité, porté aujourd’hui par la préfabrication et les matériaux performants.\n\n## Les atouts d’une A-Frame\n\n- **Un volume généreux** : le plafond suit la pente du toit et libère une grande hauteur sous faîtage, idéale pour une mezzanine.\n- **Beaucoup de lumière** : les pignons se prêtent à de grandes baies vitrées ouvertes sur le paysage.\n- **Une structure efficace** : la forme triangulaire est naturellement stable et se prête bien à la préfabrication.\n- **Une identité forte** : la silhouette est immédiatement reconnaissable, un véritable atout pour un projet d’hébergement.\n\n## Les points d’attention\n\nLes murs inclinés réduisent la surface pleinement utilisable au sol : l’aménagement intérieur doit être pensé dès la conception. L’isolation et la protection solaire des vitrages sont également essentielles sous un climat chaud.\n\n## L’A-Frame au Maroc\n\nBien conçue, avec une enveloppe isolée, une ventilation efficace et des protections solaires, une maison A-Frame en bois offre un confort agréable été comme hiver. Elle s’intègre naturellement aux paysages de l’Atlas, des plaines du Haouz ou de la côte atlantique.\n\nVous avez un projet de maison ou de cabane A-Frame ? Parlons-en.",
                'ar' => "يمكن التعرّف على منزل A-Frame من النظرة الأولى: سطحان شديدا الميل يلتقيان في القمة وينحدران حتى الأرض تقريبًا، راسمين حرف « A ». يصبح السقف في الوقت نفسه غطاءً وجدرانًا.\n\n## شكل وُلد من البساطة\n\nانتشر هذا النوع من البناء في منتصف القرن العشرين لبيوت العطل: عدد قليل من عناصر الهيكل، وتنفيذ سريع، وهيئة مميّزة. وما زال المبدأ حاضرًا اليوم بفضل التصنيع المسبق والمواد عالية الأداء.\n\n## مزايا منزل A-Frame\n\n- **حجم رحب**: يتبع السقف ميل السطح فيوفّر ارتفاعًا كبيرًا تحت القمة، مثاليًا لإنشاء ميزانين.\n- **إضاءة وافرة**: تسمح الواجهات المثلّثة بنوافذ زجاجية كبيرة مفتوحة على المنظر الطبيعي.\n- **هيكل فعّال**: الشكل المثلّث مستقرّ بطبيعته ويلائم التصنيع المسبق.\n- **هوية قوية**: هيئة يمكن التعرّف عليها فورًا، وهي ميزة حقيقية لمشاريع الإيواء.\n\n## نقاط تستحق الانتباه\n\nتقلّص الجدران المائلة المساحة القابلة للاستعمال الكامل على الأرض، لذا يجب التفكير في التهيئة الداخلية منذ التصميم. كما يُعدّ العزل وحماية الزجاج من الشمس أمرين أساسيين في المناخ الحار.\n\n## منزل A-Frame في المغرب\n\nعندما يُصمَّم جيدًا، بغلاف معزول وتهوية فعّالة وحماية من الشمس، يوفّر منزل A-Frame الخشبي راحة جيدة صيفًا وشتاءً، ويندمج بشكل طبيعي في مشاهد الأطلس وسهول الحوز والساحل الأطلسي.\n\nهل لديكم مشروع منزل أو كوخ A-Frame؟ لنتحدّث عنه.",
                'en' => "An A-frame house is recognisable at a glance: two steep roof planes meet at the ridge and run almost to the ground, drawing the letter “A”. The roof becomes both covering and walls.\n\n## A form born of simplicity\n\nThis type of construction became popular in the mid-twentieth century for holiday homes: few structural members, quick assembly and a striking silhouette. The principle is still relevant today, supported by prefabrication and high-performance materials.\n\n## The strengths of an A-frame\n\n- **Generous volume**: the ceiling follows the roof pitch, freeing up great height under the ridge — ideal for a mezzanine.\n- **Plenty of light**: the gable ends lend themselves to large glazed openings onto the landscape.\n- **An efficient structure**: the triangular form is naturally stable and well suited to prefabrication.\n- **A strong identity**: an instantly recognisable silhouette, a real asset for a hospitality project.\n\n## Points to consider\n\nSloping walls reduce the fully usable floor area, so the interior layout must be planned from the outset. Insulation and solar protection for the glazing are also essential in a hot climate.\n\n## The A-frame in Morocco\n\nWell designed — with an insulated envelope, effective ventilation and solar shading — a wooden A-frame house is comfortable in summer and winter. It blends naturally into the landscapes of the Atlas, the Haouz plains or the Atlantic coast.\n\nPlanning an A-frame house or cabin? Let’s talk.",
                'es' => "Una casa A-Frame se reconoce a primera vista: dos faldones muy inclinados se unen en la cumbrera y bajan casi hasta el suelo, dibujando la letra «A». El tejado es a la vez cubierta y muros.\n\n## Una forma nacida de la sencillez\n\nEste tipo de construcción se popularizó a mediados del siglo XX para casas de vacaciones: pocas piezas estructurales, montaje rápido y una silueta potente. El principio sigue vigente hoy, impulsado por la prefabricación y los materiales de alto rendimiento.\n\n## Las ventajas de una A-Frame\n\n- **Un volumen generoso**: el techo sigue la pendiente del tejado y libera una gran altura bajo la cumbrera, ideal para un altillo.\n- **Mucha luz**: los hastiales permiten grandes ventanales abiertos al paisaje.\n- **Una estructura eficaz**: la forma triangular es estable por naturaleza y se adapta bien a la prefabricación.\n- **Una identidad fuerte**: una silueta reconocible al instante, una gran baza para un proyecto de alojamiento.\n\n## Puntos a tener en cuenta\n\nLas paredes inclinadas reducen la superficie plenamente aprovechable, por lo que la distribución interior debe pensarse desde el diseño. El aislamiento y la protección solar de los acristalamientos son también esenciales en un clima cálido.\n\n## La A-Frame en Marruecos\n\nBien diseñada, con una envolvente aislada, una ventilación eficaz y protección solar, una casa A-Frame de madera es confortable en verano e invierno, y se integra con naturalidad en los paisajes del Atlas, las llanuras del Haouz o la costa atlántica.\n\n¿Tiene un proyecto de casa o cabaña A-Frame? Hablemos.",
            ],
            'seo_description' => [
                'fr' => 'Découvrez la maison A-Frame : origines, avantages, points d’attention et adaptation au climat marocain.',
                'ar' => 'تعرّفوا على منزل A-Frame: الأصول والمزايا ونقاط الانتباه والتكيّف مع المناخ المغربي.',
                'en' => 'Discover the A-frame house: origins, advantages, points to consider and adaptation to the Moroccan climate.',
                'es' => 'Descubra la casa A-Frame: orígenes, ventajas, puntos a considerar y adaptación al clima marroquí.',
            ],
        ],
        [
            'category' => 'outdoor-living',
            'published_at' => '2026-12-08 09:00',
            'reading_minutes' => 4,
            'slug' => [
                'fr' => 'concevoir-une-piscine-pour-le-climat-de-marrakech',
                'ar' => 'designing-a-swimming-pool-for-marrakech-climate',
                'en' => 'designing-a-swimming-pool-for-marrakech-climate',
                'es' => 'disenar-una-piscina-para-el-clima-de-marrakech',
            ],
            'title' => [
                'fr' => 'Concevoir une piscine pour le climat de Marrakech',
                'ar' => 'تصميم مسبح يلائم مناخ مراكش',
                'en' => 'Designing a swimming pool for Marrakech’s climate',
                'es' => 'Diseñar una piscina para el clima de Marrakech',
            ],
            'excerpt' => [
                'fr' => 'Implantation, ombrage, eau, filtration et abords : les bons réflexes pour une piscine agréable et économe sous le soleil de Marrakech.',
                'ar' => 'الموقع والتظليل والماء والترشيح والمحيط: الممارسات الجيدة لمسبح مريح ومقتصد تحت شمس مراكش.',
                'en' => 'Siting, shade, water, filtration and surroundings: good practice for a pleasant, efficient pool under the Marrakech sun.',
                'es' => 'Ubicación, sombra, agua, filtración y entorno: buenas prácticas para una piscina agradable y eficiente bajo el sol de Marrakech.',
            ],
            'body' => [
                'fr' => "À Marrakech, la piscine est souvent le cœur de la vie en extérieur. Étés chauds, fort ensoleillement, nuits plus fraîches en hiver et ressource en eau précieuse : sa conception mérite une attention particulière.\n\n## Bien choisir l’emplacement\n\nOrientez le bassin pour profiter du soleil aux heures où vous l’utilisez, tout en prévoyant des zones d’ombre à proximité : pergola, arbres, voiles. Éloignez-le des arbres qui perdent beaucoup de feuilles et protégez-le des vents dominants pour limiter l’évaporation.\n\n## Limiter l’évaporation et la consommation d’eau\n\n- Une **couverture** de bassin réduit fortement l’évaporation et les impuretés.\n- Une **filtration performante** et un entretien régulier limitent les vidanges.\n- Un bassin aux **dimensions adaptées** à l’usage réel est plus simple et plus économe à entretenir.\n\n## Maîtriser l’énergie\n\nUne pompe à vitesse variable, un éclairage LED et, si besoin, un chauffage solaire ou une pompe à chaleur permettent de profiter de la piscine plus longtemps tout en maîtrisant la consommation.\n\n## Soigner les abords\n\nSous un fort ensoleillement, le choix des matériaux de plage compte : privilégiez des surfaces qui chauffent peu et restent antidérapantes. Une plage en bois ou en pierre claire, des plantations adaptées au climat et des zones de repos ombragées prolongent naturellement la piscine.\n\n## Penser l’ensemble\n\nLa piscine fonctionne mieux lorsqu’elle est conçue avec la maison, la terrasse et le jardin. C’est l’approche que nous défendons : un seul projet, cohérent du premier croquis à la mise en eau.\n\nUn projet de piscine ou de rénovation ? Contactez-nous pour une première étude.",
                'ar' => "في مراكش، يكون المسبح غالبًا قلب الحياة في الهواء الطلق. صيف حار وأشعة شمس قوية وليالٍ أبرد في الشتاء وموارد مائية ثمينة: كلها عوامل تستدعي عناية خاصة بتصميمه.\n\n## اختيار الموقع المناسب\n\nوجّهوا الحوض للاستفادة من الشمس في الساعات التي تستعملونه فيها، مع توفير مناطق ظل قريبة: برجولا أو أشجار أو أشرعة. أبعدوه عن الأشجار التي تُسقط الكثير من الأوراق، واحموه من الرياح السائدة للحدّ من التبخّر.\n\n## الحدّ من التبخّر واستهلاك الماء\n\n- يقلّل **غطاء الحوض** التبخّر والشوائب بشكل كبير.\n- يحدّ **الترشيح عالي الأداء** والصيانة المنتظمة من الحاجة إلى إفراغ الحوض.\n- الحوض ذو **الأبعاد الملائمة** للاستعمال الفعلي أسهل وأقل كلفة في الصيانة.\n\n## التحكّم في الطاقة\n\nتتيح المضخّة ذات السرعة المتغيّرة والإنارة بتقنية LED، وعند الحاجة التسخين الشمسي أو المضخّة الحرارية، الاستمتاع بالمسبح لفترة أطول مع التحكّم في الاستهلاك.\n\n## العناية بالمحيط\n\nتحت أشعة الشمس القوية، يكتسي اختيار مواد محيط المسبح أهمية كبيرة: فضّلوا أسطحًا لا تسخن كثيرًا وتبقى مانعة للانزلاق. فمحيط من الخشب أو الحجر الفاتح، ونباتات ملائمة للمناخ، ومناطق استراحة مظلّلة، كلها تمدّد المسبح بشكل طبيعي.\n\n## التفكير في المجموع\n\nيعمل المسبح بشكل أفضل عندما يُصمَّم مع المنزل والشرفة والحديقة. هذه هي المقاربة التي ندافع عنها: مشروع واحد متناسق من الرسم الأول حتى ملء الحوض.\n\nلديكم مشروع مسبح أو تجديد؟ تواصلوا معنا لدراسة أولية.",
                'en' => "In Marrakech, the pool is often the heart of outdoor life. Hot summers, strong sunshine, cooler winter nights and a precious water supply all call for careful design.\n\n## Choosing the right spot\n\nOrient the pool to catch the sun at the times you use it, while planning shaded areas nearby — a pergola, trees or sails. Keep it away from trees that shed lots of leaves and shelter it from prevailing winds to limit evaporation.\n\n## Reducing evaporation and water use\n\n- A **pool cover** greatly reduces evaporation and debris.\n- **Efficient filtration** and regular maintenance limit the need to drain the pool.\n- A pool **sized to its real use** is simpler and cheaper to maintain.\n\n## Managing energy\n\nA variable-speed pump, LED lighting and, where needed, solar heating or a heat pump let you enjoy the pool for longer while keeping consumption under control.\n\n## Caring for the surroundings\n\nUnder strong sunshine, the choice of deck materials matters: favour surfaces that stay cool and slip-resistant. A timber or light-stone deck, climate-appropriate planting and shaded lounging areas naturally extend the pool.\n\n## Thinking about the whole\n\nA pool works best when it is designed together with the house, terrace and garden. That is the approach we champion: one coherent project from the first sketch to the first swim.\n\nPlanning a new pool or a renovation? Contact us for an initial study.",
                'es' => "En Marrakech, la piscina suele ser el corazón de la vida al aire libre. Veranos calurosos, sol intenso, noches más frescas en invierno y un recurso hídrico valioso: su diseño merece especial atención.\n\n## Elegir bien la ubicación\n\nOriente el vaso para aprovechar el sol en las horas en que lo utiliza y prevea zonas de sombra cercanas: pérgola, árboles o velas. Aléjelo de árboles que pierden muchas hojas y protéjalo de los vientos dominantes para limitar la evaporación.\n\n## Limitar la evaporación y el consumo de agua\n\n- Una **cubierta** reduce mucho la evaporación y la suciedad.\n- Una **filtración eficiente** y un mantenimiento regular limitan los vaciados.\n- Una piscina **dimensionada según su uso real** es más sencilla y económica de mantener.\n\n## Controlar la energía\n\nUna bomba de velocidad variable, iluminación LED y, si es necesario, calefacción solar o bomba de calor permiten disfrutar más tiempo de la piscina controlando el consumo.\n\n## Cuidar el entorno\n\nCon un sol intenso, la elección de los materiales de la playa importa: elija superficies que se calienten poco y sean antideslizantes. Una playa de madera o piedra clara, plantas adaptadas al clima y zonas de descanso a la sombra prolongan la piscina con naturalidad.\n\n## Pensar en el conjunto\n\nUna piscina funciona mejor cuando se diseña junto con la casa, la terraza y el jardín. Es el enfoque que defendemos: un único proyecto coherente, del primer boceto al primer baño.\n\n¿Tiene un proyecto de piscina o de renovación? Contáctenos para un primer estudio.",
            ],
            'seo_description' => [
                'fr' => 'Implantation, ombrage, eau, énergie et abords : nos conseils pour concevoir une piscine adaptée au climat de Marrakech.',
                'ar' => 'الموقع والتظليل والماء والطاقة والمحيط: نصائحنا لتصميم مسبح يلائم مناخ مراكش.',
                'en' => 'Siting, shade, water, energy and surroundings: our advice for designing a pool suited to the Marrakech climate.',
                'es' => 'Ubicación, sombra, agua, energía y entorno: nuestros consejos para diseñar una piscina adaptada al clima de Marrakech.',
            ],
        ],
        [
            'category' => 'architecture',
            'published_at' => '2026-12-15 09:00',
            'reading_minutes' => 5,
            'slug' => [
                'fr' => 'construction-bois-au-maroc-confort-et-isolation',
                'ar' => 'wooden-construction-in-morocco-comfort-and-insulation',
                'en' => 'wooden-construction-in-morocco-comfort-and-insulation',
                'es' => 'construccion-en-madera-en-marruecos-confort-y-aislamiento',
            ],
            'title' => [
                'fr' => 'Construction bois au Maroc : confort et isolation',
                'ar' => 'البناء بالخشب في المغرب: الراحة والعزل',
                'en' => 'Wooden construction in Morocco: comfort and insulation',
                'es' => 'Construcción en madera en Marruecos: confort y aislamiento',
            ],
            'excerpt' => [
                'fr' => 'Chaleur estivale, nuits fraîches, humidité côtière : comment une maison en bois bien conçue reste confortable toute l’année au Maroc.',
                'ar' => 'حرارة الصيف وبرودة الليالي ورطوبة الساحل: كيف يبقى المنزل الخشبي المصمّم جيدًا مريحًا طوال السنة في المغرب.',
                'en' => 'Summer heat, cool nights, coastal humidity: how a well-designed wooden house stays comfortable all year round in Morocco.',
                'es' => 'Calor estival, noches frescas, humedad costera: cómo una casa de madera bien diseñada se mantiene confortable todo el año en Marruecos.',
            ],
            'body' => [
                'fr' => "Le bois est encore peu répandu dans la construction au Maroc, mais il gagne du terrain, notamment pour les maisons individuelles et les projets d’hébergement en pleine nature. Une question revient souvent : une maison en bois est-elle confortable sous notre climat ?\n\n## Le bois, un matériau isolant\n\nLe bois conduit peu la chaleur. Associé à un isolant performant entre les montants de la structure, il forme une enveloppe qui limite les apports de chaleur l’été et les pertes la nuit et en hiver.\n\n## Les clés du confort d’été\n\n- **Isoler la toiture en priorité** : c’est elle qui reçoit le plus de rayonnement solaire.\n- **Protéger les vitrages** : débords de toit, brise-soleil, volets ou pergolas évitent la surchauffe.\n- **Ventiler** : la ventilation traversante et l’évacuation de l’air chaud en partie haute rafraîchissent naturellement l’intérieur.\n- **Ajouter de l’inertie** si nécessaire : une dalle ou certains revêtements aident à lisser les variations de température.\n\n## Durabilité et entretien\n\nUne maison en bois durable repose sur des essences et des traitements adaptés, une bonne gestion de l’eau (soubassement, débords, évacuations) et un entretien simple des finitions extérieures. Sur la côte, l’humidité et l’air salin demandent des choix spécifiques de quincaillerie et de finitions.\n\n## Les avantages d’une construction bois\n\n- Un chantier plus court grâce à la préfabrication en atelier\n- Une construction sèche et plus propre sur site\n- Un matériau renouvelable et agréable à vivre\n- Une grande liberté architecturale, de la maison A-Frame au pavillon contemporain\n\n## Notre approche\n\nChaque projet est conçu en fonction de son site : orientation, exposition au soleil et au vent, altitude, proximité de l’océan. C’est cette adaptation qui fait la différence entre une maison simplement belle et une maison confortable toute l’année.\n\nVous envisagez une construction en bois ? Échangeons sur votre projet.",
                'ar' => "ما زال الخشب قليل الانتشار في البناء بالمغرب، لكنه يكسب مكانة متزايدة، خاصة في المنازل الفردية ومشاريع الإيواء في الطبيعة. ويتكرّر سؤال: هل يكون المنزل الخشبي مريحًا في مناخنا؟\n\n## الخشب مادة عازلة\n\nالخشب ضعيف التوصيل للحرارة. وعندما يُرفق بعازل عالي الأداء بين قوائم الهيكل، يشكّل غلافًا يحدّ من دخول الحرارة صيفًا ومن فقدانها ليلًا وفي الشتاء.\n\n## مفاتيح الراحة في الصيف\n\n- **عزل السقف أولًا**: فهو الذي يتلقّى أكبر قدر من أشعة الشمس.\n- **حماية الزجاج**: بروزات السقف وكاسرات الشمس والمصاريع أو البرجولات تمنع الارتفاع المفرط للحرارة.\n- **التهوية**: التهوية المتقاطعة وتصريف الهواء الساخن من الأعلى تلطّف الداخل بشكل طبيعي.\n- **إضافة كتلة حرارية** عند الحاجة: بلاطة أو بعض التكسيات تساعد على تخفيف تقلّبات درجات الحرارة.\n\n## الديمومة والصيانة\n\nيعتمد المنزل الخشبي المتين على أنواع خشب ومعالجات ملائمة، وتدبير جيد للماء (القاعدة والبروزات والتصريف)، وصيانة بسيطة للتشطيبات الخارجية. وعلى الساحل، تتطلّب الرطوبة والهواء المالح اختيارات خاصة للتجهيزات المعدنية والتشطيبات.\n\n## مزايا البناء بالخشب\n\n- ورش أقصر بفضل التصنيع المسبق في الورشة\n- بناء جاف وأنظف في الموقع\n- مادة متجدّدة ومريحة للعيش\n- حرية معمارية كبيرة، من منزل A-Frame إلى الجناح المعاصر\n\n## مقاربتنا\n\nيُصمَّم كل مشروع حسب موقعه: الاتجاه والتعرّض للشمس والرياح والارتفاع والقرب من المحيط. هذا التكيّف هو ما يصنع الفرق بين منزل جميل فحسب ومنزل مريح طوال السنة.\n\nهل تفكّرون في بناء بالخشب؟ لنتحدّث عن مشروعكم.",
                'en' => "Wood is still relatively uncommon in Moroccan construction, but it is gaining ground — particularly for private homes and nature-based hospitality projects. One question comes up often: is a wooden house comfortable in our climate?\n\n## Wood as an insulating material\n\nWood is a poor conductor of heat. Combined with high-performance insulation between the studs, it forms an envelope that limits heat gain in summer and heat loss at night and in winter.\n\n## Keys to summer comfort\n\n- **Insulate the roof first**: it receives the most solar radiation.\n- **Protect the glazing**: roof overhangs, sunshades, shutters or pergolas prevent overheating.\n- **Ventilate**: cross-ventilation and exhausting hot air at high level cool the interior naturally.\n- **Add thermal mass** where useful: a slab or certain floor finishes help smooth out temperature swings.\n\n## Durability and maintenance\n\nA durable wooden house relies on suitable species and treatments, good water management (plinths, overhangs, drainage) and simple maintenance of exterior finishes. On the coast, humidity and salt air call for specific choices of fixings and finishes.\n\n## The advantages of building in wood\n\n- A shorter build thanks to workshop prefabrication\n- Dry, cleaner construction on site\n- A renewable material that is pleasant to live with\n- Great architectural freedom, from A-frame houses to contemporary pavilions\n\n## Our approach\n\nEvery project is designed for its site: orientation, exposure to sun and wind, altitude and proximity to the ocean. That adaptation is what separates a house that is simply beautiful from one that is comfortable all year round.\n\nConsidering a wooden build? Let’s talk about your project.",
                'es' => "La madera aún es poco habitual en la construcción en Marruecos, pero gana terreno, sobre todo en viviendas unifamiliares y proyectos de alojamiento en la naturaleza. Una pregunta se repite: ¿es confortable una casa de madera en nuestro clima?\n\n## La madera, un material aislante\n\nLa madera conduce poco el calor. Combinada con un aislante eficiente entre los montantes de la estructura, forma una envolvente que limita la entrada de calor en verano y las pérdidas por la noche y en invierno.\n\n## Claves del confort en verano\n\n- **Aislar primero la cubierta**: es la que recibe más radiación solar.\n- **Proteger los acristalamientos**: aleros, parasoles, contraventanas o pérgolas evitan el sobrecalentamiento.\n- **Ventilar**: la ventilación cruzada y la evacuación del aire caliente por la parte alta refrescan el interior de forma natural.\n- **Añadir inercia** si es necesario: una losa o ciertos revestimientos ayudan a suavizar las variaciones de temperatura.\n\n## Durabilidad y mantenimiento\n\nUna casa de madera duradera se basa en especies y tratamientos adecuados, una buena gestión del agua (zócalo, aleros, evacuaciones) y un mantenimiento sencillo de los acabados exteriores. En la costa, la humedad y el aire salino exigen elecciones específicas de herrajes y acabados.\n\n## Las ventajas de construir en madera\n\n- Una obra más corta gracias a la prefabricación en taller\n- Una construcción en seco y más limpia en el lugar\n- Un material renovable y agradable para vivir\n- Gran libertad arquitectónica, de la casa A-Frame al pabellón contemporáneo\n\n## Nuestro enfoque\n\nCada proyecto se diseña según su emplazamiento: orientación, exposición al sol y al viento, altitud y cercanía al océano. Esa adaptación marca la diferencia entre una casa simplemente bonita y una casa confortable todo el año.\n\n¿Está pensando en construir en madera? Hablemos de su proyecto.",
            ],
            'seo_description' => [
                'fr' => 'Isolation, ventilation, protection solaire et durabilité : comment une maison en bois reste confortable sous le climat marocain.',
                'ar' => 'العزل والتهوية والحماية من الشمس والديمومة: كيف يبقى المنزل الخشبي مريحًا في المناخ المغربي.',
                'en' => 'Insulation, ventilation, solar protection and durability: how a wooden house stays comfortable in the Moroccan climate.',
                'es' => 'Aislamiento, ventilación, protección solar y durabilidad: cómo una casa de madera se mantiene confortable en el clima marroquí.',
            ],
        ],

        // Travel articles, one file each. For the same date, the last one is shown first.
        require __DIR__.'/posts/choose-sustainable-nature-stay.php',
        require __DIR__.'/posts/stargazing-destinations.php',
        require __DIR__.'/posts/climbing-mount-toubkal.php',
        require __DIR__.'/posts/morocco-desert-agafay-zagora-merzouga.php',
        require __DIR__.'/posts/world-cup-2030-morocco-tourism.php',
        require __DIR__.'/posts/open-tourist-accommodation-morocco.php',
        require __DIR__.'/posts/a-frame-houses-around-the-world.php',
        require __DIR__.'/posts/day-trips-from-marrakech.php',
        require __DIR__.'/posts/best-time-to-visit-morocco.php',

        // Articles for investors, mostly from the Gulf (a live site gets them from the add_investor_articles migration).
        require __DIR__.'/posts/riad-apartment-or-cabins.php',
        require __DIR__.'/posts/morocco-investment-incentives-tourism.php',
        require __DIR__.'/posts/world-cup-2030-investing-in-moroccan-tourism.php',
        require __DIR__.'/posts/morocco-taxes-and-profit-transfers.php',
        require __DIR__.'/posts/buying-land-in-morocco-as-a-foreigner.php',
        require __DIR__.'/posts/how-to-invest-in-morocco-from-the-gulf.php',
    ],
];
