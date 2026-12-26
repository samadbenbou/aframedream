<?php

/*
 * Editorial collections (collection_items). Each item: title/body as {fr, ar, en, es} + non-translatable data.
 * Market figures are official statistics with their source; update them yearly from the admin (CMS → Collections).
 */
$i = fn (array $title, ?array $body = null, array $data = []) => ['title' => $title, 'body' => $body, 'data' => $data];

$ministry = 'https://mtaess.gov.ma/fr/chiffres-cles/';
$reference = 'Reference site aframedream.framer.website — verify before publishing';

return [
    'why_choose' => [
        $i(
            ['fr' => 'Une seule équipe', 'ar' => 'فريق واحد', 'en' => 'One team', 'es' => 'Un solo equipo'],
            ['fr' => 'Conception, construction bois, piscine et paysage coordonnés par un interlocuteur unique.', 'ar' => 'التصميم والبناء بالخشب والمسبح والحديقة، ينسّقها محاور واحد.', 'en' => 'Design, timber construction, pool and landscape coordinated by a single point of contact.', 'es' => 'Diseño, construcción en madera, piscina y paisaje coordinados por un único interlocutor.'],
            ['icon' => 'users']
        ),
        $i(
            ['fr' => 'L’architecture d’abord', 'ar' => 'العمارة أولًا', 'en' => 'Architecture first', 'es' => 'La arquitectura primero'],
            ['fr' => 'Chaque projet part du site, de la lumière et des usages, pour un résultat juste et intemporel.', 'ar' => 'ينطلق كل مشروع من الموقع والضوء وطريقة الاستعمال، لنتيجة متوازنة وخالدة.', 'en' => 'Every project starts from the site, the light and the way you live, for a result that is right and timeless.', 'es' => 'Cada proyecto parte del lugar, la luz y los usos, para un resultado justo y atemporal.'],
            ['icon' => 'ruler']
        ),
        $i(
            ['fr' => 'Le bois, maîtrisé', 'ar' => 'الخشب بإتقان', 'en' => 'Wood, mastered', 'es' => 'La madera, dominada'],
            ['fr' => 'Des essences, des traitements et des détails adaptés au climat marocain.', 'ar' => 'أنواع خشب ومعالجات وتفاصيل ملائمة للمناخ المغربي.', 'en' => 'Species, treatments and details suited to the Moroccan climate.', 'es' => 'Especies, tratamientos y detalles adaptados al clima marroquí.'],
            ['icon' => 'trees']
        ),
        $i(
            ['fr' => 'Transparence', 'ar' => 'الشفافية', 'en' => 'Transparency', 'es' => 'Transparencia'],
            ['fr' => 'Devis détaillés, planning partagé et suivi régulier, du premier échange à la livraison.', 'ar' => 'عروض أسعار مفصّلة وجدول زمني مشترك ومتابعة منتظمة، من أول لقاء إلى التسليم.', 'en' => 'Detailed quotations, a shared schedule and regular updates, from first meeting to handover.', 'es' => 'Presupuestos detallados, calendario compartido y seguimiento regular, del primer contacto a la entrega.'],
            ['icon' => 'file-check']
        ),
    ],

    'approach_steps' => [
        $i(['fr' => 'Échange & étude du site', 'ar' => 'اللقاء ودراسة الموقع', 'en' => 'Discovery & site study', 'es' => 'Encuentro y estudio del terreno'],
            ['fr' => 'Comprendre vos besoins, votre budget et le terrain.', 'ar' => 'فهم احتياجاتكم وميزانيتكم والأرض.', 'en' => 'Understanding your needs, budget and site.', 'es' => 'Comprender sus necesidades, su presupuesto y el terreno.'], ['icon' => 'map-pin']),
        $i(['fr' => 'Conception', 'ar' => 'التصميم', 'en' => 'Design', 'es' => 'Diseño'],
            ['fr' => 'Plans, matériaux, ambiances et premières estimations.', 'ar' => 'المخطّطات والمواد والأجواء والتقديرات الأولى.', 'en' => 'Plans, materials, atmospheres and first estimates.', 'es' => 'Planos, materiales, ambientes y primeras estimaciones.'], ['icon' => 'pen-tool']),
        $i(['fr' => 'Devis & planning', 'ar' => 'عرض السعر والجدول الزمني', 'en' => 'Quotation & schedule', 'es' => 'Presupuesto y calendario'],
            ['fr' => 'Un devis détaillé et un calendrier clair avant tout démarrage.', 'ar' => 'عرض سعر مفصّل وجدول زمني واضح قبل أي انطلاقة.', 'en' => 'A detailed quotation and a clear timeline before any work begins.', 'es' => 'Un presupuesto detallado y un calendario claro antes de empezar.'], ['icon' => 'calendar-check']),
        $i(['fr' => 'Réalisation', 'ar' => 'الإنجاز', 'en' => 'Construction', 'es' => 'Construcción'],
            ['fr' => 'Préfabrication en atelier, chantier coordonné et contrôle qualité.', 'ar' => 'تصنيع مسبق في الورشة، ورش منسّق ومراقبة الجودة.', 'en' => 'Workshop prefabrication, coordinated site work and quality control.', 'es' => 'Prefabricación en taller, obra coordinada y control de calidad.'], ['icon' => 'hammer']),
        $i(['fr' => 'Livraison & suivi', 'ar' => 'التسليم والمتابعة', 'en' => 'Handover & care', 'es' => 'Entrega y seguimiento'],
            ['fr' => 'Un lieu prêt à vivre, et un accompagnement après la livraison.', 'ar' => 'مكان جاهز للعيش، ومرافقة بعد التسليم.', 'en' => 'A place ready to live in, with support after handover.', 'es' => 'Un lugar listo para vivir, con acompañamiento tras la entrega.'], ['icon' => 'key-round']),
    ],

    'project_highlights' => [
        $i(['fr' => 'Le concept A-Frame', 'ar' => 'مفهوم A-Frame', 'en' => 'The A-frame concept', 'es' => 'El concepto A-Frame'],
            ['fr' => 'Une silhouette iconique et des volumes intérieurs hauts et lumineux.', 'ar' => 'هيئة أيقونية وفضاءات داخلية مرتفعة ومضيئة.', 'en' => 'An iconic silhouette with tall, bright interiors.', 'es' => 'Una silueta icónica con interiores altos y luminosos.'], ['icon' => 'triangle']),
        $i(['fr' => 'Construction bois isolée', 'ar' => 'بناء خشبي معزول', 'en' => 'Insulated wooden construction', 'es' => 'Construcción de madera aislada'],
            ['fr' => 'Une enveloppe performante pour le confort en été comme en hiver.', 'ar' => 'غلاف عالي الأداء للراحة صيفًا وشتاءً.', 'en' => 'A high-performance envelope for comfort in summer and winter.', 'es' => 'Una envolvente eficiente para el confort en verano e invierno.'], ['icon' => 'layers']),
        $i(['fr' => 'Composants préfabriqués', 'ar' => 'مكوّنات مُصنّعة مسبقًا', 'en' => 'Prefabricated components', 'es' => 'Componentes prefabricados'],
            ['fr' => 'Des éléments préparés en atelier, avec précision.', 'ar' => 'عناصر تُحضَّر في الورشة بدقّة.', 'en' => 'Elements prepared precisely in the workshop.', 'es' => 'Elementos preparados con precisión en taller.'], ['icon' => 'boxes']),
        $i(['fr' => 'Installation efficace', 'ar' => 'تركيب فعّال', 'en' => 'Installation efficiency', 'es' => 'Montaje eficiente'],
            ['fr' => 'Un chantier plus court, plus propre et respectueux du terrain.', 'ar' => 'ورش أقصر وأنظف ويحترم الأرض.', 'en' => 'A shorter, cleaner build that respects the land.', 'es' => 'Una obra más corta, limpia y respetuosa con el terreno.'], ['icon' => 'timer']),
        $i(['fr' => 'Efficacité énergétique', 'ar' => 'النجاعة الطاقية', 'en' => 'Energy efficiency', 'es' => 'Eficiencia energética'],
            ['fr' => 'Isolation, ventilation naturelle et protections solaires.', 'ar' => 'العزل والتهوية الطبيعية والحماية من الشمس.', 'en' => 'Insulation, natural ventilation and solar shading.', 'es' => 'Aislamiento, ventilación natural y protección solar.'], ['icon' => 'leaf']),
        $i(['fr' => 'Énergie solaire', 'ar' => 'الطاقة الشمسية', 'en' => 'Solar energy', 'es' => 'Energía solar'],
            ['fr' => 'Intégration de solutions solaires pour plus d’autonomie.', 'ar' => 'دمج حلول شمسية لمزيد من الاستقلالية.', 'en' => 'Integrated solar solutions for greater autonomy.', 'es' => 'Soluciones solares integradas para más autonomía.'], ['icon' => 'sun']),
        $i(['fr' => 'Hébergement touristique moderne', 'ar' => 'إيواء سياحي حديث', 'en' => 'Modern tourist accommodation', 'es' => 'Alojamiento turístico moderno'],
            ['fr' => 'Des unités confortables, pensées pour l’accueil des voyageurs.', 'ar' => 'وحدات مريحة مصمّمة لاستقبال المسافرين.', 'en' => 'Comfortable units designed to welcome travellers.', 'es' => 'Unidades confortables pensadas para recibir viajeros.'], ['icon' => 'bed-double']),
        $i(['fr' => 'En harmonie avec le paysage', 'ar' => 'في انسجام مع المشهد الطبيعي', 'en' => 'In harmony with the landscape', 'es' => 'En armonía con el paisaje'],
            ['fr' => 'Une implantation discrète, à l’échelle du paysage marocain.', 'ar' => 'حضور هادئ بمقياس المشهد المغربي.', 'en' => 'A discreet presence, at the scale of the Moroccan landscape.', 'es' => 'Una implantación discreta, a la escala del paisaje marroquí.'], ['icon' => 'mountain']),
    ],

    'location_highlights' => [
        $i(['fr' => 'L’axe RN8', 'ar' => 'محور الطريق RN8', 'en' => 'The RN8 corridor', 'es' => 'El eje RN8'],
            ['fr' => 'La route qui relie Marrakech à Essaouira et à la côte atlantique.', 'ar' => 'الطريق الرابط بين مراكش والصويرة والساحل الأطلسي.', 'en' => 'The road linking Marrakech to Essaouira and the Atlantic coast.', 'es' => 'La carretera que une Marrakech con Esauira y la costa atlántica.'], ['icon' => 'route', 'value' => 'RN8']),
        $i(['fr' => 'Côté Marrakech', 'ar' => 'جهة مراكش', 'en' => 'The Marrakech side', 'es' => 'Lado Marrakech'],
            ['fr' => 'Première destination touristique du Maroc, desservie par l’aéroport international Marrakech-Menara.', 'ar' => 'الوجهة السياحية الأولى في المغرب، يخدمها مطار مراكش المنارة الدولي.', 'en' => "Morocco's leading tourist destination, served by Marrakech-Menara international airport.", 'es' => 'Primer destino turístico de Marruecos, con el aeropuerto internacional Marrakech-Menara.'], ['icon' => 'plane']),
        $i(['fr' => 'Côté Essaouira', 'ar' => 'جهة الصويرة', 'en' => 'The Essaouira side', 'es' => 'Lado Esauira'],
            ['fr' => 'Une médina classée au patrimoine mondial de l’UNESCO et la côte atlantique.', 'ar' => 'مدينة عتيقة مصنّفة تراثًا عالميًا لدى اليونسكو، والساحل الأطلسي.', 'en' => 'A UNESCO World Heritage medina and the Atlantic coastline.', 'es' => 'Una medina declarada Patrimonio Mundial por la UNESCO y la costa atlántica.'], ['icon' => 'waves']),
        $i(['fr' => 'Un paysage ouvert', 'ar' => 'مشهد طبيعي مفتوح', 'en' => 'An open landscape', 'es' => 'Un paisaje abierto'],
            ['fr' => 'Campagne, grands horizons et arganeraie aux abords d’Essaouira.', 'ar' => 'أرياف وآفاق رحبة وغابة الأركان في محيط الصويرة.', 'en' => 'Countryside, wide horizons and argan woodland near Essaouira.', 'es' => 'Campiña, grandes horizontes y bosque de argán cerca de Esauira.'], ['icon' => 'trees']),
    ],

    'investment_features' => [
        $i(['fr' => 'Revenus & services', 'ar' => 'المداخيل والخدمات', 'en' => 'Revenue & Services', 'es' => 'Ingresos y servicios'],
            ['fr' => 'Un hébergement touristique nature complété de services aux voyageurs. Le modèle d’exploitation est détaillé dans l’étude d’investissement.', 'ar' => 'إيواء سياحي في الطبيعة تُكمّله خدمات للمسافرين. نموذج الاستغلال مفصّل في دراسة الاستثمار.', 'en' => 'Nature-inspired tourist accommodation complemented by guest services. The operating model is detailed in the investment study.', 'es' => 'Alojamiento turístico en la naturaleza complementado con servicios para los huéspedes. El modelo de explotación se detalla en el estudio de inversión.'], ['icon' => 'concierge-bell']),
        $i(['fr' => 'Le tourisme au Maroc', 'ar' => 'السياحة في المغرب', 'en' => 'Tourism in Morocco', 'es' => 'El turismo en Marruecos'],
            ['fr' => 'Une destination qui a accueilli un nombre record de visiteurs en 2025, avec Marrakech en tête des nuitées.', 'ar' => 'وجهة استقبلت عددًا قياسيًا من الزوار سنة 2025، مع تصدّر مراكش لليالي المبيت.', 'en' => 'A destination that welcomed a record number of visitors in 2025, with Marrakech leading overnight stays.', 'es' => 'Un destino que recibió un número récord de visitantes en 2025, con Marrakech a la cabeza en pernoctaciones.'], ['icon' => 'globe']),
        $i(['fr' => 'Retour sur investissement', 'ar' => 'العائد على الاستثمار', 'en' => 'Return on Investment', 'es' => 'Retorno de la inversión'],
            ['fr' => 'Nous ne publions pas de projections en ligne. Les hypothèses et chiffres sont présentés dans l’étude d’investissement, transmise sur demande.', 'ar' => 'لا ننشر توقّعات على الإنترنت. تُعرض الفرضيات والأرقام في دراسة الاستثمار التي نرسلها عند الطلب.', 'en' => 'We do not publish projections online. Assumptions and figures are presented in the investment study, provided on request.', 'es' => 'No publicamos proyecciones en línea. Las hipótesis y cifras se presentan en el estudio de inversión, disponible bajo petición.'], ['icon' => 'chart-line', 'cta' => 'request_study']),
        $i(['fr' => 'Durabilité environnementale', 'ar' => 'الاستدامة البيئية', 'en' => 'Environmental Sustainability', 'es' => 'Sostenibilidad ambiental'],
            ['fr' => 'Bois, préfabrication, sobriété énergétique et solaire : un impact maîtrisé sur le site.', 'ar' => 'الخشب والتصنيع المسبق والاقتصاد في الطاقة والطاقة الشمسية: أثر متحكَّم فيه على الموقع.', 'en' => 'Wood, prefabrication, energy sobriety and solar power: a controlled impact on the site.', 'es' => 'Madera, prefabricación, sobriedad energética y energía solar: un impacto controlado en el terreno.'], ['icon' => 'leaf']),
        $i(['fr' => 'Design architectural', 'ar' => 'التصميم المعماري', 'en' => 'Architectural Design', 'es' => 'Diseño arquitectónico'],
            ['fr' => 'Une architecture A-Frame identifiable, élégante et photogénique.', 'ar' => 'عمارة A-Frame مميّزة وأنيقة وجذّابة بصريًا.', 'en' => 'Distinctive, elegant and photogenic A-frame architecture.', 'es' => 'Una arquitectura A-Frame reconocible, elegante y fotogénica.'], ['icon' => 'triangle']),
        $i(['fr' => 'Flexibilité & mobilité', 'ar' => 'المرونة والتنقّل', 'en' => 'Flexibility & Mobility', 'es' => 'Flexibilidad y movilidad'],
            ['fr' => 'Des unités préfabriquées, modulables et adaptables à différents terrains.', 'ar' => 'وحدات مُصنّعة مسبقًا، قابلة للتعديل والتكيّف مع أراضٍ مختلفة.', 'en' => 'Prefabricated, modular units adaptable to different sites.', 'es' => 'Unidades prefabricadas, modulares y adaptables a distintos terrenos.'], ['icon' => 'move']),
    ],

    'investment_steps' => [
        $i(['en' => 'Read the short guide', 'fr' => 'Lisez le guide court', 'ar' => 'اقرأ الدليل المختصر', 'es' => 'Lea la guía breve'],
            ['en' => 'A few pages with pictures: the project, the stages and the questions to ask.', 'fr' => 'Quelques pages illustrées : le projet, les étapes et les questions à poser.', 'ar' => 'بضع صفحات مصوّرة: المشروع والمراحل والأسئلة التي ينبغي طرحها.', 'es' => 'Unas pocas páginas ilustradas: el proyecto, las etapas y las preguntas que hacer.']),
        $i(['en' => 'Talk to us', 'fr' => 'Parlez-nous', 'ar' => 'تحدّث معنا', 'es' => 'Hable con nosotros'],
            ['en' => 'By video call, on WhatsApp or in Marrakech. Tell us your budget and your goal.', 'fr' => 'En visioconférence, sur WhatsApp ou à Marrakech. Dites-nous votre budget et votre objectif.', 'ar' => 'عبر مكالمة مرئية أو واتساب أو في مراكش. أخبرنا بميزانيتك وهدفك.', 'es' => 'Por videollamada, WhatsApp o en Marrakech. Cuéntenos su presupuesto y su objetivo.']),
        $i(['en' => 'Receive the investment study', 'fr' => 'Recevez l’étude d’investissement', 'ar' => 'استلم دراسة الاستثمار', 'es' => 'Reciba el estudio de inversión'],
            ['en' => 'Costs, assumptions, calendar and risks, in writing.', 'fr' => 'Coûts, hypothèses, calendrier et risques, par écrit.', 'ar' => 'التكاليف والفرضيات والجدول الزمني والمخاطر، كتابةً.', 'es' => 'Costes, hipótesis, calendario y riesgos, por escrito.']),
        $i(['en' => 'Have everything checked', 'fr' => 'Faites tout vérifier', 'ar' => 'تحقّق من كل شيء', 'es' => 'Haga que lo revisen todo'],
            ['en' => 'Take the time to consult your lawyer, notary or adviser, and come to see the land.', 'fr' => 'Prenez le temps de consulter votre avocat, votre notaire ou votre conseiller, et venez voir le terrain.', 'ar' => 'خذ وقتك لاستشارة محاميك أو موثّقك أو مستشارك، وتعال لرؤية الأرض.', 'es' => 'Tómese el tiempo de consultar a su abogado, notario o asesor y venga a ver el terreno.']),
        $i(['en' => 'Sign the agreement', 'fr' => 'Signez l’accord', 'ar' => 'وقّع الاتفاق', 'es' => 'Firme el acuerdo'],
            ['en' => 'Your amount, your share and the duration are fixed before any payment.', 'fr' => 'Votre montant, votre part et la durée sont fixés avant tout versement.', 'ar' => 'يُحدَّد مبلغك وحصتك والمدة قبل أي دفع.', 'es' => 'Su importe, su parte y la duración se fijan antes de cualquier pago.']),
        $i(['en' => 'Follow the build, then the rentals', 'fr' => 'Suivez le chantier, puis les locations', 'ar' => 'تابع البناء ثم الإيجار', 'es' => 'Siga la obra y después los alquileres'],
            ['en' => 'You follow the construction stage by stage, until the first travellers arrive.', 'fr' => 'Vous suivez la construction étape par étape, jusqu’à l’arrivée des premiers voyageurs.', 'ar' => 'تتابع البناء مرحلة بمرحلة، إلى حين وصول أول المسافرين.', 'es' => 'Sigue la construcción etapa por etapa, hasta la llegada de los primeros viajeros.']),
    ],

    // The project in a few figures: the title is the figure
    'investment_facts' => [
        $i(['en' => '19.8 M', 'fr' => '19,8 M', 'ar' => '19.8 مليون', 'es' => '19,8 M'],
            ['en' => 'Visitors in Morocco in 2025, a record. 14% more than in 2024. Source: Ministry of Tourism.', 'fr' => 'Visiteurs au Maroc en 2025, un record. 14 % de plus qu’en 2024. Source : ministère du Tourisme.', 'ar' => 'زائر للمغرب سنة 2025، رقم قياسي. بزيادة 14% عن سنة 2024. المصدر: وزارة السياحة.', 'es' => 'Visitantes en Marruecos en 2025, un récord. Un 14 % más que en 2024. Fuente: Ministerio de Turismo.'], ['icon' => 'plane']),
        $i(['en' => '2030', 'fr' => '2030', 'ar' => '2030', 'es' => '2030'],
            ['en' => 'FIFA World Cup, co-hosted by Morocco. With Spain and Portugal. Marrakech is one of the six Moroccan cities in the bid.', 'fr' => 'Coupe du monde, co-organisée par le Maroc. Avec l’Espagne et le Portugal. Marrakech est l’une des six villes marocaines du dossier.', 'ar' => 'كأس العالم، بتنظيم مشترك مع المغرب. مع إسبانيا والبرتغال. مراكش من بين ست مدن مغربية في ملف الترشيح.', 'es' => 'Mundial de fútbol, coorganizado por Marruecos. Con España y Portugal. Marrakech es una de las seis ciudades marroquíes de la candidatura.'], ['icon' => 'globe']),
        $i(['en' => '15 years', 'fr' => '15 ans', 'ar' => '15 سنة', 'es' => '15 años'],
            ['en' => 'Planned life of the project. A long-term rental project, well beyond the World Cup.', 'fr' => 'Durée prévue du projet. Un projet locatif de long terme, bien au-delà de la Coupe du monde.', 'ar' => 'المدة المتوقعة للمشروع. مشروع تأجير طويل الأمد، يمتد إلى ما بعد كأس العالم بكثير.', 'es' => 'Duración prevista del proyecto. Un proyecto de alquiler a largo plazo, mucho más allá del Mundial.'], ['icon' => 'calendar-check']),
        // Samad, 2026-12-26: a share of the profits. Never present it as guaranteed or as a yearly return.
        $i(['en' => '10%', 'fr' => '10 %', 'ar' => '10%', 'es' => '10 %'],
            ['en' => 'Each investor’s share of the project’s profits. It depends on real results and is not guaranteed.', 'fr' => 'La part de chaque investisseur dans les bénéfices du projet. Elle dépend des résultats réels et n’est pas garantie.', 'ar' => 'حصة كل مستثمر من أرباح المشروع. وهي مرتبطة بالنتائج الفعلية وغير مضمونة.', 'es' => 'La parte de cada inversor en los beneficios del proyecto. Depende de los resultados reales y no está garantizada.'], ['icon' => 'coins']),
    ],

    // Pictures: content/media.php, made with tools/cabin-tour/stages.py
    // Costs in MAD and weeks: our own estimates for one 6 × 6 m cabin, December 2026, to replace with quotations.
    // Checked against the price of a furnished 37 m² cabin: https://ecolodgeluxury.ma/catalogue/
    'build_stages' => [
        $i(['en' => 'The land', 'fr' => 'Le terrain', 'ar' => 'الأرض', 'es' => 'El terreno'],
            ['en' => 'We check the land and its permits, then mark out the cabin.', 'fr' => 'Nous vérifions le terrain et ses autorisations, puis nous traçons l’implantation.', 'ar' => 'نتحقّق من الأرض وتراخيصها، ثم نحدّد موقع الكوخ.', 'es' => 'Comprobamos el terreno y sus permisos y marcamos la cabaña.'], ['icon' => 'map-pin', 'cost_min' => 25000, 'cost_max' => 45000, 'weeks_min' => 4, 'weeks_max' => 8]),
        $i(['en' => 'The foundation', 'fr' => 'Les fondations', 'ar' => 'الأساس', 'es' => 'Los cimientos'],
            ['en' => 'A raised base on small footings protects the wood and disturbs little soil.', 'fr' => 'Une base surélevée sur de petits plots protège le bois et touche peu le sol.', 'ar' => 'قاعدة مرتفعة على دعامات صغيرة تحمي الخشب ولا تمسّ التربة إلا قليلًا.', 'es' => 'Una base elevada sobre pequeñas zapatas protege la madera y altera poco el suelo.'], ['icon' => 'layers', 'cost_min' => 35000, 'cost_max' => 55000, 'weeks_min' => 2, 'weeks_max' => 3]),
        $i(['en' => 'The wooden frame', 'fr' => 'La charpente', 'ar' => 'الهيكل الخشبي', 'es' => 'La estructura de madera'],
            ['en' => 'The beams are cut in the workshop, then assembled on site into the “A”.', 'fr' => 'Les poutres sont taillées en atelier, puis assemblées sur place pour former le « A ».', 'ar' => 'تُقطع العوارض في الورشة ثم تُركَّب في الموقع لتشكّل حرف «A».', 'es' => 'Las vigas se cortan en el taller y se ensamblan en obra formando la «A».'], ['icon' => 'triangle', 'cost_min' => 110000, 'cost_max' => 140000, 'weeks_min' => 2, 'weeks_max' => 3]),
        $i(['en' => 'Roof and glass', 'fr' => 'Toiture et vitrages', 'ar' => 'السقف والزجاج', 'es' => 'Cubierta y cristales'],
            ['en' => 'Insulation, metal roof and large windows close the cabin.', 'fr' => 'Isolation, toiture métallique et grandes baies ferment la cabane.', 'ar' => 'العزل والسقف المعدني والنوافذ الكبيرة تُغلق الكوخ.', 'es' => 'Aislamiento, cubierta metálica y grandes ventanales cierran la cabaña.'], ['icon' => 'home', 'cost_min' => 90000, 'cost_max' => 120000, 'weeks_min' => 2, 'weeks_max' => 3]),
        $i(['en' => 'Interior, terrace and pool', 'fr' => 'Intérieur, terrasse et piscine', 'ar' => 'الداخل والشرفة والمسبح', 'es' => 'Interior, terraza y piscina'],
            ['en' => 'Kitchen, bathroom, furniture, solar panels and the outdoor areas.', 'fr' => 'Cuisine, salle d’eau, mobilier, panneaux solaires et espaces extérieurs.', 'ar' => 'المطبخ والحمّام والأثاث والألواح الشمسية والفضاءات الخارجية.', 'es' => 'Cocina, baño, muebles, paneles solares y espacios exteriores.'], ['icon' => 'armchair', 'cost_min' => 150000, 'cost_max' => 190000, 'weeks_min' => 4, 'weeks_max' => 6]),
        $i(['en' => 'Ready for guests', 'fr' => 'Prête à accueillir', 'ar' => 'جاهز لاستقبال الضيوف', 'es' => 'Lista para los huéspedes'],
            ['en' => 'The garden is planted, the cabin is listed and the first travellers arrive.', 'fr' => 'Le jardin est planté, la cabane est mise en ligne et les premiers voyageurs arrivent.', 'ar' => 'تُغرس الحديقة ويُعرض الكوخ للحجز ويصل أول المسافرين.', 'es' => 'Se planta el jardín, se publica la cabaña y llegan los primeros viajeros.'], ['icon' => 'key-round', 'cost_min' => 10000, 'cost_max' => 20000, 'weeks_min' => 1, 'weeks_max' => 2]),
    ],

    // Office des Changes, investments in foreign currency: https://www.oc.gov.ma/en/non-resident-foreigners/foreign-investment-morocco
    'investor_abroad' => [
        $i(['en' => 'Your transfers', 'fr' => 'Vos transferts', 'ar' => 'تحويلاتك المالية', 'es' => 'Sus transferencias'],
            ['en' => 'For an investment paid in foreign currency, Moroccan rules guarantee that you can transfer the income and the sale proceeds abroad. Keep every bank document.', 'fr' => 'Pour un investissement financé en devises, la réglementation marocaine garantit le transfert à l’étranger des revenus et du produit de la cession. Conservez chaque document bancaire.', 'ar' => 'عندما يُموَّل الاستثمار بالعملة الأجنبية، تضمن القوانين المغربية تحويل المداخيل وحصيلة البيع إلى الخارج. احتفظ بكل وثيقة بنكية.', 'es' => 'Si la inversión se paga en divisas, la normativa marroquí garantiza la transferencia al extranjero de los ingresos y del producto de la venta. Guarde todos los documentos bancarios.'], ['icon' => 'coins']),
        $i(['en' => 'The land', 'fr' => 'Le terrain', 'ar' => 'الأرض', 'es' => 'El terreno'],
            ['en' => 'Foreigners cannot buy farmland as it is: a certificate of non-agricultural use is needed first. Ask for the status of the land in writing.', 'fr' => 'Un étranger ne peut pas acheter une terre agricole en l’état : il faut d’abord une attestation de vocation non agricole. Demandez le statut du terrain par écrit.', 'ar' => 'لا يمكن للأجانب شراء أرض فلاحية على حالها، بل يلزم أولًا الحصول على شهادة عدم الصبغة الفلاحية. اطلب وضعية الأرض كتابةً.', 'es' => 'Un extranjero no puede comprar suelo agrícola tal cual: antes se necesita un certificado de uso no agrícola. Pida por escrito la situación del terreno.'], ['icon' => 'map-pin']),
        $i(['en' => 'The contract', 'fr' => 'Le contrat', 'ar' => 'العقد', 'es' => 'El contrato'],
            ['en' => 'Amount, duration, your share and how you leave the project: everything is written. Have it read by your own lawyer or notary.', 'fr' => 'Montant, durée, votre part et conditions de sortie : tout est écrit. Faites-le relire par votre propre avocat ou notaire.', 'ar' => 'المبلغ والمدة وحصتك وشروط الخروج من المشروع: كل شيء مكتوب. اعرضه على محاميك أو موثّقك الخاص.', 'es' => 'Importe, duración, su parte y cómo salir del proyecto: todo queda escrito. Haga que lo revise su propio abogado o notario.'], ['icon' => 'file-check']),
        $i(['en' => 'The meeting', 'fr' => 'La rencontre', 'ar' => 'اللقاء', 'es' => 'La reunión'],
            ['en' => 'Talk to us by video call or WhatsApp from where you are, then visit us in Marrakech.', 'fr' => 'Échangeons en visioconférence ou sur WhatsApp, où que vous soyez, puis rencontrons-nous à Marrakech.', 'ar' => 'تحدّث معنا عبر مكالمة مرئية أو واتساب من مكانك، ثم زرنا في مراكش.', 'es' => 'Hable con nosotros por videollamada o WhatsApp desde donde esté y visítenos después en Marrakech.'], ['icon' => 'calendar-check']),
    ],

    // Areas named by Samad, 2026-12-26: no plot is confirmed. Rules: decree 2-04-683, see the article on buying land.
    // The whole site from a drone, in the order of the pictures in media.php
    'estate_views' => [
        $i(['en' => 'The whole site', 'fr' => 'Le domaine entier', 'ar' => 'الموقع كاملًا', 'es' => 'Todo el terreno'],
            ['en' => 'Four A-frame cabins on fenced land beside the RN8, with a restaurant and a small café near the entrance.', 'fr' => 'Quatre cabanes A-Frame sur un terrain clôturé au bord de la RN8, avec un restaurant et un petit café près de l’entrée.', 'ar' => 'أربعة أكواخ A-Frame على أرض مسيّجة بجانب الطريق الوطنية رقم 8، مع مطعم ومقهى صغير قرب المدخل.', 'es' => 'Cuatro cabañas A-Frame en un terreno vallado junto a la RN8, con un restaurante y una pequeña cafetería cerca de la entrada.']),
        $i(['en' => 'A pool for each cabin', 'fr' => 'Une piscine par cabane', 'ar' => 'مسبح لكل كوخ', 'es' => 'Una piscina por cabaña'],
            ['en' => 'Each cabin has its own pool and terrace. Guests walk between them on footpaths lined with lavender, away from the cars.', 'fr' => 'Chaque cabane a sa piscine et sa terrasse. Les voyageurs circulent à pied, sur des allées bordées de lavande, loin des voitures.', 'ar' => 'لكل كوخ مسبحه وشرفته. ويتنقل النزلاء مشيًا في ممرات تحفّها الخزامى، بعيدًا عن السيارات.', 'es' => 'Cada cabaña tiene su piscina y su terraza. Los huéspedes caminan por senderos bordeados de lavanda, lejos de los coches.']),
        $i(['en' => 'The entrance on the RN8', 'fr' => 'L’entrée sur la RN8', 'ar' => 'المدخل على الطريق الوطنية رقم 8', 'es' => 'La entrada en la RN8'],
            ['en' => 'A timber gate leads straight to the car park. The restaurant and café can also welcome travellers passing on the road.', 'fr' => 'Un portail en bois mène directement au parking. Le restaurant et le café peuvent aussi accueillir les voyageurs de passage.', 'ar' => 'بوابة خشبية تقود مباشرة إلى موقف السيارات. ويمكن للمطعم والمقهى استقبال المسافرين العابرين أيضًا.', 'es' => 'Un portón de madera lleva directamente al aparcamiento. El restaurante y la cafetería también pueden recibir a los viajeros de paso.']),
        $i(['en' => 'Sun and water on site', 'fr' => 'Le soleil et l’eau sur place', 'ar' => 'الشمس والماء في الموقع', 'es' => 'Sol y agua en el terreno'],
            ['en' => 'Ground-mounted solar panels at the back of the land and a wooden water tower help supply the site.', 'fr' => 'Des panneaux solaires posés au sol, au fond du terrain, et un château d’eau en bois aident à alimenter le domaine.', 'ar' => 'ألواح شمسية مثبتة على الأرض في آخر الموقع وخزان ماء خشبي مرتفع يساعدان على تزويده.', 'es' => 'Unos paneles solares en el suelo, al fondo del terreno, y una torre de agua de madera ayudan a abastecerlo.']),
    ],

    'project_land' => [
        $i(['en' => 'Chichaoua, Tafetachte, Ounagha', 'fr' => 'Chichaoua, Tafetachte, Ounagha', 'ar' => 'شيشاوة، تفتاشت، أوناغة', 'es' => 'Chichaoua, Tafetachte, Ounagha'],
            ['en' => 'Three areas between Marrakech and Essaouira where we are looking for land. No plot is confirmed yet.', 'fr' => 'Trois zones entre Marrakech et Essaouira où nous cherchons un terrain. Aucun terrain n’est encore confirmé.', 'ar' => 'ثلاث مناطق بين مراكش والصويرة نبحث فيها عن أرض. لم تُؤكَّد أي قطعة بعد.', 'es' => 'Tres zonas entre Marrakech y Esauira donde buscamos terreno. Todavía no hay ninguno confirmado.'], ['icon' => 'map-pin']),
        $i(['en' => 'Urban land', 'fr' => 'Terrain urbain', 'ar' => 'أرض حضرية', 'es' => 'Suelo urbano'],
            ['en' => 'Not all land is farmland. Inside an urban perimeter, foreigners can in principle buy a building plot. The land title and the planning rules must be checked.', 'fr' => 'Tout n’est pas agricole. Dans un périmètre urbain, un étranger peut en principe acheter un terrain constructible. Il faut vérifier le titre foncier et les règles d’urbanisme.', 'ar' => 'ليست كل الأراضي فلاحية. داخل المجال الحضري، يمكن للأجنبي من حيث المبدأ شراء أرض قابلة للبناء. ويجب التحقق من الرسم العقاري وقواعد التعمير.', 'es' => 'No todo el suelo es agrícola. Dentro del perímetro urbano, un extranjero puede en principio comprar un solar. Hay que comprobar el título de propiedad y las normas urbanísticas.'], ['icon' => 'building']),
        $i(['en' => 'Land in the countryside', 'fr' => 'Terrain à la campagne', 'ar' => 'أرض في الريف', 'es' => 'Suelo en el campo'],
            ['en' => 'It is usually treated as farmland. For a tourism project, a foreign buyer first needs the certificate of non-agricultural use, requested from the Regional Investment Centre.', 'fr' => 'Souvent considéré comme agricole. Pour un projet touristique, un étranger doit d’abord obtenir l’attestation de vocation non agricole (Centre régional d’investissement).', 'ar' => 'تُعد غالبًا أرضًا فلاحية. ولإقامة مشروع سياحي، يحتاج المشتري الأجنبي أولًا إلى شهادة عدم الصبغة الفلاحية، ويطلبها من المركز الجهوي للاستثمار.', 'es' => 'Suele considerarse agrícola. Para un proyecto turístico, el comprador extranjero necesita antes el certificado de uso no agrícola, que se solicita al Centro Regional de Inversión.'], ['icon' => 'trees']),
        $i(['en' => 'Before we choose a plot', 'fr' => 'Avant de choisir un terrain', 'ar' => 'قبل اختيار الأرض', 'es' => 'Antes de elegir un terreno'],
            ['en' => 'The information note from the urban agency says whether the plot can be built on. We also check the land title, water, electricity and road access.', 'fr' => 'La note de renseignements de l’agence urbaine dit si le terrain est constructible. Nous vérifions aussi le titre foncier, l’eau, l’électricité et l’accès routier.', 'ar' => 'تبيّن مذكرة المعلومات من الوكالة الحضرية إن كان البناء ممكنًا. ونتحقق أيضًا من الرسم العقاري والماء والكهرباء والطريق.', 'es' => 'La nota informativa de la agencia urbana indica si se puede construir. También comprobamos el título de propiedad, el agua, la electricidad y el acceso por carretera.'], ['icon' => 'file-check']),
    ],

    'market_indicators' => [
        $i(['fr' => 'Arrivées touristiques au Maroc', 'ar' => 'الوافدون السياحيون على المغرب', 'en' => 'Tourist arrivals in Morocco', 'es' => 'Llegadas turísticas a Marruecos'],
            ['fr' => 'Record historique, +14 % par rapport à 2024.', 'ar' => 'رقم قياسي تاريخي، +14٪ مقارنة بسنة 2024.', 'en' => 'An all-time record, up 14% on 2024.', 'es' => 'Récord histórico, +14 % respecto a 2024.'],
            ['value' => 19.8, 'unit' => 'M', 'year' => 2025, 'change' => '+14%', 'scope' => 'national', 'source' => 'Ministry of Tourism', 'source_url' => $ministry]),
        $i(['fr' => 'Nuitées en hébergement classé', 'ar' => 'ليالي المبيت في مؤسسات الإيواء المصنّفة', 'en' => 'Overnight stays in classified accommodation', 'es' => 'Pernoctaciones en alojamiento clasificado'],
            ['fr' => 'Au niveau national, +9 % sur un an.', 'ar' => 'على الصعيد الوطني، +9٪ في سنة.', 'en' => 'Nationwide, up 9% year on year.', 'es' => 'A nivel nacional, +9 % interanual.'],
            ['value' => 43.4, 'unit' => 'M', 'year' => 2025, 'change' => '+9%', 'scope' => 'national', 'source' => 'Tourism Observatory', 'source_url' => $ministry]),
        $i(['fr' => 'Recettes voyages', 'ar' => 'مداخيل الأسفار', 'en' => 'Travel receipts', 'es' => 'Ingresos por viajes'],
            ['fr' => 'Recettes en devises, environ +21 % par rapport à 2024.', 'ar' => 'مداخيل بالعملة الصعبة، حوالي +21٪ مقارنة بسنة 2024.', 'en' => 'Foreign-currency receipts, about 21% higher than in 2024.', 'es' => 'Ingresos en divisas, alrededor de un 21 % más que en 2024.'],
            ['value' => 138, 'unit' => 'Md MAD', 'year' => 2025, 'change' => '+21%', 'scope' => 'national', 'source' => 'Office des Changes / Ministry of Economy and Finance', 'source_url' => 'https://www.oc.gov.ma']),
        $i(['fr' => 'Nuitées à Marrakech', 'ar' => 'ليالي المبيت في مراكش', 'en' => 'Overnight stays in Marrakech', 'es' => 'Pernoctaciones en Marrakech'],
            ['fr' => 'En hébergement classé, +3 % ; première destination du pays.', 'ar' => 'في مؤسسات الإيواء المصنّفة، +3٪؛ الوجهة الأولى في البلاد.', 'en' => 'In classified accommodation, up 3%; the country’s leading destination.', 'es' => 'En alojamiento clasificado, +3 %; primer destino del país.'],
            ['value' => 13.66, 'unit' => 'M', 'year' => 2025, 'change' => '+3%', 'scope' => 'marrakech', 'source' => 'Tourism Observatory', 'source_url' => $ministry]),
        $i(['fr' => 'Taux d’occupation à Marrakech', 'ar' => 'نسبة الإشغال في مراكش', 'en' => 'Occupancy rate in Marrakech', 'es' => 'Tasa de ocupación en Marrakech'],
            ['fr' => 'Taux annuel en hébergement classé, +2 points ; Marrakech concentre 31 % des nuitées nationales.', 'ar' => 'النسبة السنوية في مؤسسات الإيواء المصنّفة، +2 نقطة؛ وتستأثر مراكش بـ31٪ من ليالي المبيت الوطنية.', 'en' => 'Annual rate in classified accommodation, up 2 points; Marrakech accounts for 31% of national overnight stays.', 'es' => 'Tasa anual en alojamiento clasificado, +2 puntos; Marrakech concentra el 31 % de las pernoctaciones nacionales.'],
            ['value' => 73, 'unit' => '%', 'year' => 2025, 'change' => '+2 pts', 'scope' => 'marrakech', 'source' => 'Tourism Observatory', 'source_url' => $ministry]),
        $i(['fr' => 'Nuitées à Essaouira', 'ar' => 'ليالي المبيت في الصويرة', 'en' => 'Overnight stays in Essaouira', 'es' => 'Pernoctaciones en Esauira'],
            ['fr' => 'En hébergement classé, +7 % sur un an.', 'ar' => 'في مؤسسات الإيواء المصنّفة، +7٪ في سنة.', 'en' => 'In classified accommodation, up 7% year on year.', 'es' => 'En alojamiento clasificado, +7 % interanual.'],
            ['value' => 1.249, 'unit' => 'M', 'year' => 2025, 'change' => '+7%', 'scope' => 'essaouira', 'source' => 'Tourism Observatory', 'source_url' => $ministry]),
    ],

    'market_series' => [
        $i(['fr' => 'Arrivées touristiques au Maroc (millions)', 'ar' => 'الوافدون السياحيون على المغرب (بالملايين)', 'en' => 'Tourist arrivals in Morocco (millions)', 'es' => 'Llegadas turísticas a Marruecos (millones)'],
            ['fr' => '2020 et 2021, marquées par la pandémie, ne sont pas représentées.', 'ar' => 'لا تُعرض سنتا 2020 و2021 المتأثرتان بالجائحة.', 'en' => '2020 and 2021, affected by the pandemic, are not shown.', 'es' => 'No se muestran 2020 y 2021, afectados por la pandemia.'],
            ['unit' => 'M', 'chart' => 'bar', 'points' => [
                ['label' => '2019', 'value' => 12.9], ['label' => '2022', 'value' => 10.9], ['label' => '2023', 'value' => 14.5],
                ['label' => '2024', 'value' => 17.4], ['label' => '2025', 'value' => 19.8],
            ], 'source' => 'Ministry of Tourism', 'source_url' => $ministry]),
        $i(['fr' => 'Recettes voyages (milliards de MAD)', 'ar' => 'مداخيل الأسفار (بمليارات الدراهم)', 'en' => 'Travel receipts (billion MAD)', 'es' => 'Ingresos por viajes (miles de millones de MAD)'],
            ['fr' => 'Recettes en devises liées aux voyages.', 'ar' => 'مداخيل العملة الصعبة المرتبطة بالأسفار.', 'en' => 'Foreign-currency receipts from travel.', 'es' => 'Ingresos en divisas procedentes de los viajes.'],
            ['unit' => 'Md MAD', 'chart' => 'bar', 'points' => [
                ['label' => '2023', 'value' => 104.7], ['label' => '2024', 'value' => 112.5], ['label' => '2025', 'value' => 138],
            ], 'source' => 'Office des Changes', 'source_url' => 'https://www.oc.gov.ma']),
    ],

    // Guide form — options only, not investment packages
    'budget_options' => [
        $i(['fr' => 'Moins de 10 000 €', 'ar' => 'أقل من 10.000 يورو', 'en' => 'Under €10,000', 'es' => 'Menos de 10.000 €'], null, ['value' => 'under_10k']),
        $i(['fr' => '10 000 € – 25 000 €', 'ar' => 'من 10.000 إلى 25.000 يورو', 'en' => '€10,000–€25,000', 'es' => '10.000 € – 25.000 €'], null, ['value' => '10k_25k']),
        $i(['fr' => '25 000 € – 50 000 €', 'ar' => 'من 25.000 إلى 50.000 يورو', 'en' => '€25,000–€50,000', 'es' => '25.000 € – 50.000 €'], null, ['value' => '25k_50k']),
        $i(['fr' => '50 000 € – 100 000 €', 'ar' => 'من 50.000 إلى 100.000 يورو', 'en' => '€50,000–€100,000', 'es' => '50.000 € – 100.000 €'], null, ['value' => '50k_100k']),
        $i(['fr' => 'Plus de 100 000 €', 'ar' => 'أكثر من 100.000 يورو', 'en' => 'Above €100,000', 'es' => 'Más de 100.000 €'], null, ['value' => 'over_100k']),
        $i(['fr' => 'Pas encore décidé', 'ar' => 'لم أقرّر بعد', 'en' => 'Not decided yet', 'es' => 'Aún no lo he decidido'], null, ['value' => 'not_decided']),
    ],

    // Contact / quote form — project budget
    'contact_budget_options' => [
        $i(['fr' => 'Moins de 200 000 MAD', 'ar' => 'أقل من 200.000 درهم', 'en' => 'Under 200,000 MAD', 'es' => 'Menos de 200.000 MAD'], null, ['value' => 'under_200k_mad']),
        $i(['fr' => '200 000 – 500 000 MAD', 'ar' => 'من 200.000 إلى 500.000 درهم', 'en' => '200,000–500,000 MAD', 'es' => '200.000 – 500.000 MAD'], null, ['value' => '200k_500k_mad']),
        $i(['fr' => '500 000 – 1 000 000 MAD', 'ar' => 'من 500.000 إلى 1.000.000 درهم', 'en' => '500,000–1,000,000 MAD', 'es' => '500.000 – 1.000.000 MAD'], null, ['value' => '500k_1m_mad']),
        $i(['fr' => '1 000 000 – 2 000 000 MAD', 'ar' => 'من 1.000.000 إلى 2.000.000 درهم', 'en' => '1,000,000–2,000,000 MAD', 'es' => '1.000.000 – 2.000.000 MAD'], null, ['value' => '1m_2m_mad']),
        $i(['fr' => 'Plus de 2 000 000 MAD', 'ar' => 'أكثر من 2.000.000 درهم', 'en' => 'Above 2,000,000 MAD', 'es' => 'Más de 2.000.000 MAD'], null, ['value' => 'over_2m_mad']),
        $i(['fr' => 'Pas encore défini', 'ar' => 'لم يُحدَّد بعد', 'en' => 'Not defined yet', 'es' => 'Aún no definido'], null, ['value' => 'not_defined']),
    ],

    'investment_interests' => [
        $i(['fr' => 'Acquérir une ou plusieurs unités A-Frame', 'ar' => 'اقتناء وحدة أو أكثر من A-Frame', 'en' => 'Owning one or more A-frame units', 'es' => 'Adquirir una o varias unidades A-Frame'], null, ['value' => 'unit_ownership']),
        $i(['fr' => 'Co-investissement dans le projet', 'ar' => 'الاستثمار المشترك في المشروع', 'en' => 'Co-investing in the project', 'es' => 'Coinversión en el proyecto'], null, ['value' => 'co_investment']),
        $i(['fr' => 'Partenariat (exploitation, services)', 'ar' => 'شراكة (الاستغلال، الخدمات)', 'en' => 'Partnership (operations, services)', 'es' => 'Asociación (explotación, servicios)'], null, ['value' => 'partnership']),
        $i(['fr' => 'Apport de terrain', 'ar' => 'المساهمة بأرض', 'en' => 'Contributing land', 'es' => 'Aportación de terreno'], null, ['value' => 'land_contribution']),
        $i(['fr' => 'Simple information pour le moment', 'ar' => 'مجرّد استعلام في الوقت الحالي', 'en' => 'Information only for now', 'es' => 'Solo información por ahora'], null, ['value' => 'information_only']),
    ],

    // Founders as presented on the owner's reference site (aframedream.framer.website); portraits are installed by MediaSeeder.
    'team_members' => [
        $i(
            ['fr' => 'Samad BENBOU', 'ar' => 'Samad BENBOU', 'en' => 'Samad BENBOU', 'es' => 'Samad BENBOU'],
            ['fr' => 'Fondateur', 'ar' => 'المؤسس', 'en' => 'Founder', 'es' => 'Fundador'],
            ['image' => 'media/site/team-samad-benbou.webp', 'linkedin' => null]
        ),
        $i(
            ['fr' => 'Soumiya TAGUIYA', 'ar' => 'Soumiya TAGUIYA', 'en' => 'Soumiya TAGUIYA', 'es' => 'Soumiya TAGUIYA'],
            ['fr' => 'Relations investisseurs', 'ar' => 'علاقات المستثمرين', 'en' => 'Investor relations', 'es' => 'Relaciones con inversores'],
            ['image' => 'media/site/team-soumiya-taguiya.webp', 'linkedin' => null]
        ),
    ],

    // Intentionally empty until the owner adds real testimonials
    'testimonials' => [],

    // Figures shown on the owner's reference site. Seeded INACTIVE: the owner confirms each one against company records,
    // then switches it on in Admin → Content → Collections → Company figures.
    'stats' => array_map(fn ($item) => $item + ['is_active' => false], [
        $i(['fr' => 'Dirhams investis', 'ar' => 'درهم مستثمر', 'en' => 'Dirhams invested', 'es' => 'Dírhams invertidos'], null, ['value' => '189K', 'unit' => '', 'source' => $reference]),
        $i(['fr' => 'Investisseurs', 'ar' => 'مستثمرين', 'en' => 'Investors', 'es' => 'Inversores'], null, ['value' => '+4', 'unit' => '', 'source' => $reference]),
        $i(['fr' => 'Années d’expérience', 'ar' => 'سنوات من الخبرة', 'en' => 'Years of experience', 'es' => 'Años de experiencia'], null, ['value' => '+2', 'unit' => '', 'source' => $reference]),
        $i(['fr' => 'A-Frame construite', 'ar' => 'منزل A-Frame مُنجَز', 'en' => 'A-frame built', 'es' => 'A-Frame construida'], null, ['value' => '+1', 'unit' => '', 'source' => $reference]),
    ]),
];
