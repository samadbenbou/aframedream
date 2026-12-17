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
        $i(['fr' => 'Découvrir le projet', 'ar' => 'اكتشاف المشروع', 'en' => 'Discover the project', 'es' => 'Descubrir el proyecto'],
            ['fr' => 'Parcourez le concept, la localisation et le contexte du marché.', 'ar' => 'تعرّف على المفهوم والموقع وسياق السوق.', 'en' => 'Explore the concept, the location and the market context.', 'es' => 'Conozca el concepto, la ubicación y el contexto de mercado.']),
        $i(['fr' => 'Demander le guide investisseur', 'ar' => 'طلب دليل الاستثمار', 'en' => 'Request the investment guide', 'es' => 'Solicitar la guía de inversión'],
            ['fr' => 'Recevez immédiatement le guide de présentation.', 'ar' => 'توصّل فورًا بدليل التقديم.', 'en' => 'Receive the presentation guide immediately.', 'es' => 'Reciba al instante la guía de presentación.']),
        $i(['fr' => 'Planifier un échange', 'ar' => 'تحديد موعد للنقاش', 'en' => 'Schedule a discussion', 'es' => 'Programar una conversación'],
            ['fr' => 'Rencontrez notre équipe, à Marrakech ou en visioconférence.', 'ar' => 'التقِ بفريقنا في مراكش أو عبر الاتصال المرئي.', 'en' => 'Meet our team in Marrakech or by video call.', 'es' => 'Reúnase con nuestro equipo en Marrakech o por videollamada.']),
        $i(['fr' => 'Étudier l’étude d’investissement', 'ar' => 'الاطلاع على دراسة الاستثمار', 'en' => 'Review the investment study', 'es' => 'Revisar el estudio de inversión'],
            ['fr' => 'Analysez les hypothèses, les coûts et le calendrier.', 'ar' => 'حلّل الفرضيات والتكاليف والجدول الزمني.', 'en' => 'Analyse the assumptions, costs and timeline.', 'es' => 'Analice las hipótesis, los costes y el calendario.']),
        $i(['fr' => 'Échanger sur les modalités', 'ar' => 'مناقشة صيغ المشاركة', 'en' => 'Discuss participation options', 'es' => 'Hablar de las modalidades'],
            ['fr' => 'Définissez ensemble la formule de participation adaptée.', 'ar' => 'حدّدوا معًا صيغة المشاركة الملائمة.', 'en' => 'Define together the participation option that suits you.', 'es' => 'Definan juntos la fórmula de participación adecuada.']),
        $i(['fr' => 'Accords formels', 'ar' => 'الاتفاقيات الرسمية', 'en' => 'Formal agreements', 'es' => 'Acuerdos formales'],
            ['fr' => 'Le cas échéant, formalisation par des accords écrits.', 'ar' => 'عند الاقتضاء، تُضفى الصبغة الرسمية باتفاقيات مكتوبة.', 'en' => 'Where applicable, proceed through written agreements.', 'es' => 'En su caso, formalización mediante acuerdos escritos.']),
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
