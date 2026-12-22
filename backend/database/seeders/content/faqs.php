<?php

/* FAQs: general, investment and per-service (keyed by service key from services.php). */
$q = fn (array $question, array $answer) => ['question' => $question, 'answer' => $answer];

return [
    'general' => [
        $q(
            ['fr' => 'Dans quelles régions intervenez-vous ?', 'ar' => 'في أي مناطق تشتغلون؟', 'en' => 'Which regions do you work in?', 'es' => '¿En qué regiones trabajan?'],
            ['fr' => 'Nous sommes basés à Marrakech et intervenons principalement dans la région Marrakech-Safi. Pour les projets dans d’autres régions du Maroc, contactez-nous : nous étudions chaque demande.', 'ar' => 'مقرّنا في مراكش ونشتغل أساسًا في جهة مراكش-آسفي. بالنسبة للمشاريع في جهات أخرى من المغرب، تواصلوا معنا: ندرس كل طلب.', 'en' => 'We are based in Marrakech and work mainly in the Marrakech-Safi region. For projects elsewhere in Morocco, get in touch — we review every request.', 'es' => 'Estamos en Marrakech y trabajamos principalmente en la región de Marrakech-Safi. Para proyectos en otras regiones de Marruecos, contáctenos: estudiamos cada solicitud.']
        ),
        $q(
            ['fr' => 'Comment se déroule un premier rendez-vous ?', 'ar' => 'كيف يتمّ اللقاء الأول؟', 'en' => 'How does a first meeting work?', 'es' => '¿Cómo es una primera reunión?'],
            ['fr' => 'Nous échangeons sur votre projet, votre terrain, vos envies et votre budget, à notre atelier de Gueliz, sur site ou en visioconférence. Cette première rencontre est sans engagement.', 'ar' => 'نتحدّث عن مشروعكم وأرضكم ورغباتكم وميزانيتكم، في مقرّنا بجيليز أو في الموقع أو عبر الاتصال المرئي. هذا اللقاء الأول دون أي التزام.', 'en' => 'We discuss your project, site, wishes and budget — at our Gueliz studio, on site or by video call. This first meeting carries no commitment.', 'es' => 'Hablamos de su proyecto, terreno, deseos y presupuesto, en nuestro estudio de Gueliz, en el lugar o por videollamada. Esta primera reunión no implica ningún compromiso.']
        ),
        $q(
            ['fr' => 'Proposez-vous des devis détaillés ?', 'ar' => 'هل تقدّمون عروض أسعار مفصّلة؟', 'en' => 'Do you provide detailed quotations?', 'es' => '¿Ofrecen presupuestos detallados?'],
            ['fr' => 'Oui. Après l’étude de votre projet, nous établissons un devis poste par poste, avec les quantités, les prix unitaires et la TVA, ainsi qu’un planning prévisionnel.', 'ar' => 'نعم. بعد دراسة مشروعكم، نعدّ عرض سعر مفصّلًا بندًا بندًا، مع الكميات والأثمنة الأحادية والضريبة على القيمة المضافة، إضافة إلى جدول زمني تقديري.', 'en' => 'Yes. After studying your project we prepare an itemised quotation with quantities, unit prices and VAT, together with a provisional schedule.', 'es' => 'Sí. Tras estudiar su proyecto, elaboramos un presupuesto partida por partida, con cantidades, precios unitarios e IVA, junto con un calendario previsional.']
        ),
        $q(
            ['fr' => 'La construction bois est-elle adaptée au climat de Marrakech ?', 'ar' => 'هل يلائم البناء بالخشب مناخ مراكش؟', 'en' => 'Is wooden construction suited to the Marrakech climate?', 'es' => '¿Es la construcción en madera adecuada para el clima de Marrakech?'],
            ['fr' => 'Oui, à condition de bien la concevoir : choix des essences et des traitements, isolation performante, ventilation, protections solaires et détails constructifs adaptés à la chaleur et aux écarts de température.', 'ar' => 'نعم، شريطة تصميمه جيدًا: اختيار أنواع الخشب والمعالجات، عزل عالي الأداء، تهوية، حماية من الشمس، وتفاصيل بناء ملائمة للحرارة ولتقلّبات درجات الحرارة.', 'en' => 'Yes, provided it is well designed: the right species and treatments, high-performance insulation, ventilation, solar shading and construction details suited to heat and temperature swings.', 'es' => 'Sí, siempre que esté bien diseñada: especies y tratamientos adecuados, aislamiento eficiente, ventilación, protección solar y detalles constructivos adaptados al calor y a los cambios de temperatura.']
        ),
        $q(
            ['fr' => 'Pouvez-vous gérer un projet complet (maison, piscine et jardin) ?', 'ar' => 'هل يمكنكم تدبير مشروع متكامل (بيت ومسبح وحديقة)؟', 'en' => 'Can you handle a complete project (house, pool and garden)?', 'es' => '¿Pueden gestionar un proyecto completo (casa, piscina y jardín)?'],
            ['fr' => 'C’est notre spécialité : une seule équipe coordonne la construction bois, la piscine, le paysage et les aménagements extérieurs, pour un résultat cohérent.', 'ar' => 'هذا تخصّصنا: فريق واحد ينسّق البناء بالخشب والمسبح وتنسيق الحدائق وتهيئة المساحات الخارجية، لنتيجة متناسقة.', 'en' => 'That is our speciality: one team coordinates the timber construction, pool, landscape and outdoor spaces for a coherent result.', 'es' => 'Es nuestra especialidad: un solo equipo coordina la construcción en madera, la piscina, el paisaje y los espacios exteriores, para un resultado coherente.']
        ),
        $q(
            ['fr' => 'Comment vous contacter rapidement ?', 'ar' => 'كيف يمكن التواصل معكم بسرعة؟', 'en' => 'How can I reach you quickly?', 'es' => '¿Cómo puedo contactarles rápidamente?'],
            ['fr' => 'Par WhatsApp ou téléphone au +212 604-537295, par e-mail à contact@aframedream.ma, ou via le formulaire de contact du site.', 'ar' => 'عبر واتساب أو الهاتف على الرقم ‎+212 604-537295، أو عبر البريد الإلكتروني contact@aframedream.ma، أو من خلال استمارة الاتصال في الموقع.', 'en' => 'By WhatsApp or phone on +212 604-537295, by email at contact@aframedream.ma, or through the contact form on this website.', 'es' => 'Por WhatsApp o teléfono al +212 604-537295, por correo a contact@aframedream.ma o mediante el formulario de contacto del sitio.']
        ),
    ],

    'investment' => [
        $q(
            ['fr' => 'Qu’est-ce qu’une maison A-Frame ?', 'ar' => 'ما هو منزل A-Frame؟', 'en' => 'What is an A-frame house?', 'es' => '¿Qué es una casa A-Frame?'],
            ['fr' => 'C’est une maison dont la toiture forme deux pans très inclinés qui se rejoignent au faîtage et descendent jusqu’au sol, dessinant la lettre « A ». Cette forme crée un intérieur haut et lumineux, et une silhouette immédiatement reconnaissable.', 'ar' => 'هو منزل يتكوّن سقفه من سطحين شديدي الميل يلتقيان في القمة وينحدران حتى الأرض، راسمين حرف « A ». يمنح هذا الشكل فضاءً داخليًا مرتفعًا ومضيئًا وهيئة يمكن التعرّف عليها فورًا.', 'en' => 'It is a house whose roof is formed by two steep planes that meet at the ridge and run down to the ground, drawing the letter “A”. The shape creates a tall, bright interior and an instantly recognisable silhouette.', 'es' => 'Es una casa cuyo tejado está formado por dos faldones muy inclinados que se unen en la cumbrera y bajan hasta el suelo, dibujando la letra «A». Esta forma crea un interior alto y luminoso y una silueta reconocible al instante.']
        ),
        $q(
            ['fr' => 'Qu’est-ce qui rend ce concept architectural différent ?', 'ar' => 'ما الذي يميّز هذا المفهوم المعماري؟', 'en' => 'What makes this architectural concept different?', 'es' => '¿Qué hace diferente este concepto arquitectónico?'],
            ['fr' => 'L’association d’une forme iconique, d’une construction bois isolée et de composants préfabriqués : des unités confortables, rapides à installer, sobres en énergie et pensées pour s’intégrer au paysage marocain.', 'ar' => 'الجمع بين شكل أيقوني وبناء خشبي معزول ومكوّنات مُصنّعة مسبقًا: وحدات مريحة وسريعة التركيب ومقتصدة في الطاقة ومصمّمة للاندماج في المشهد المغربي.', 'en' => 'The combination of an iconic form, insulated wooden construction and prefabricated components: comfortable units that are quick to install, energy-efficient and designed to blend into the Moroccan landscape.', 'es' => 'La combinación de una forma icónica, una construcción de madera aislada y componentes prefabricados: unidades confortables, rápidas de montar, eficientes y pensadas para integrarse en el paisaje marroquí.']
        ),
        $q(
            ['fr' => 'Où se situe le projet ?', 'ar' => 'أين يقع المشروع؟', 'en' => 'Where is the project located?', 'es' => '¿Dónde se encuentra el proyecto?'],
            ['fr' => 'Le projet démarre au Maroc, entre Marrakech et Essaouira, le long de la route RN8. Les terrains et le phasage précis sont présentés dans l’étude d’investissement.', 'ar' => 'ينطلق المشروع في المغرب، بين مراكش والصويرة، على طول الطريق RN8. تُعرض الأراضي ومراحل الإنجاز بدقّة في دراسة الاستثمار.', 'en' => 'The project starts in Morocco, between Marrakech and Essaouira, along the RN8 road. The exact plots and phasing are presented in the investment study.', 'es' => 'El proyecto comienza en Marruecos, entre Marrakech y Esauira, a lo largo de la carretera RN8. Los terrenos y las fases concretas se presentan en el estudio de inversión.']
        ),
        $q(
            ['fr' => 'Quels matériaux de construction sont utilisés ?', 'ar' => 'ما هي مواد البناء المستعملة؟', 'en' => 'What construction materials are used?', 'es' => '¿Qué materiales de construcción se utilizan?'],
            ['fr' => 'Une structure en bois, des panneaux isolés, des menuiseries performantes et des finitions naturelles, complétés par des solutions solaires. Les spécifications détaillées figurent dans l’étude d’investissement.', 'ar' => 'هيكل خشبي وألواح معزولة ونوافذ وأبواب عالية الأداء وتشطيبات طبيعية، تكمّلها حلول شمسية. توجد المواصفات المفصّلة في دراسة الاستثمار.', 'en' => 'A timber structure, insulated panels, high-performance joinery and natural finishes, complemented by solar solutions. Detailed specifications are included in the investment study.', 'es' => 'Una estructura de madera, paneles aislados, carpintería de alto rendimiento y acabados naturales, complementados con soluciones solares. Las especificaciones detalladas figuran en el estudio de inversión.']
        ),
        $q(
            ['fr' => 'Combien de temps dure la construction ?', 'ar' => 'كم تستغرق مدة البناء؟', 'en' => 'How long does construction take?', 'es' => '¿Cuánto dura la construcción?'],
            ['fr' => 'La préfabrication réduit nettement la durée du chantier sur site. Le calendrier précis dépend des autorisations, du terrain et du nombre d’unités : il est présenté dans l’étude d’investissement et lors de nos échanges.', 'ar' => 'يقلّص التصنيع المسبق مدة الورش في الموقع بشكل ملحوظ. ويرتبط الجدول الزمني الدقيق بالتراخيص والأرض وعدد الوحدات، ويُعرض في دراسة الاستثمار وخلال لقاءاتنا.', 'en' => 'Prefabrication significantly shortens on-site work. The precise timeline depends on permits, the site and the number of units; it is presented in the investment study and during our meetings.', 'es' => 'La prefabricación reduce notablemente la duración de la obra. El calendario preciso depende de los permisos, el terreno y el número de unidades, y se presenta en el estudio de inversión y en nuestras reuniones.']
        ),
        $q(
            ['fr' => 'Que comprend un investissement ?', 'ar' => 'ماذا يشمل الاستثمار؟', 'en' => 'What does an investment include?', 'es' => '¿Qué incluye una inversión?'],
            ['fr' => 'Cela dépend de la formule de participation retenue. Le périmètre, les coûts et les engagements de chaque partie sont détaillés dans l’étude d’investissement et discutés lors d’un rendez-vous, avant toute décision.', 'ar' => 'يتوقّف ذلك على صيغة المشاركة المختارة. يُفصَّل النطاق والتكاليف والتزامات كل طرف في دراسة الاستثمار، وتُناقش خلال لقاء قبل أي قرار.', 'en' => 'It depends on the participation option chosen. The scope, costs and commitments of each party are detailed in the investment study and discussed in a meeting before any decision.', 'es' => 'Depende de la fórmula de participación elegida. El alcance, los costes y los compromisos de cada parte se detallan en el estudio de inversión y se comentan en una reunión antes de cualquier decisión.']
        ),
        $q(
            ['fr' => 'Combien coûte une unité A-Frame ?', 'ar' => 'كم تبلغ تكلفة وحدة A-Frame؟', 'en' => 'How much does an A-frame unit cost?', 'es' => '¿Cuánto cuesta una unidad A-Frame?'],
            ['fr' => 'Le coût dépend de la surface, du niveau de finition, du terrain et du nombre d’unités. Nous ne publions pas de prix génériques : demandez l’étude d’investissement ou un devis détaillé, établi poste par poste pour votre projet.', 'ar' => 'تتوقف التكلفة على المساحة ومستوى التشطيب والأرض وعدد الوحدات. لا ننشر أسعارًا عامة: اطلبوا دراسة الاستثمار أو عرض أسعار مفصّلًا، معدًّا بندًا ببند لمشروعكم.', 'en' => 'The cost depends on the floor area, the level of finish, the site and the number of units. We do not publish generic prices: request the investment study or a detailed, itemised quotation prepared for your project.', 'es' => 'El coste depende de la superficie, el nivel de acabados, el terreno y el número de unidades. No publicamos precios genéricos: solicite el estudio de inversión o un presupuesto detallado, partida por partida, para su proyecto.']
        ),
        $q(
            ['fr' => 'Une maison A-Frame est-elle un bon investissement ?', 'ar' => 'هل يُعدّ منزل A-Frame استثمارًا جيدًا؟', 'en' => 'Are A-frame homes a good investment?', 'es' => '¿Es una casa A-Frame una buena inversión?'],
            ['fr' => 'Le concept a de vrais atouts — une silhouette distinctive, une construction préfabriquée rapide et une bonne efficacité énergétique — mais aucun rendement n’est garanti : le résultat dépend de l’emplacement, de la gestion, de la demande et des coûts. L’étude d’investissement présente nos hypothèses et leurs sources ; nous recommandons aussi l’avis d’un conseiller indépendant.', 'ar' => 'يتمتّع المفهوم بمزايا حقيقية — هيئة مميّزة وبناء مسبق الصنع سريع ونجاعة طاقية جيدة — لكن لا يوجد أي عائد مضمون: فالنتيجة تتوقف على الموقع والتسيير والطلب والتكاليف. تعرض دراسة الاستثمار فرضياتنا ومصادرها، وننصح أيضًا باستشارة مستشار مستقل.', 'en' => 'The concept has real strengths — a distinctive silhouette, fast prefabricated construction and good energy efficiency — but no return is guaranteed: results depend on location, management, demand and costs. The investment study sets out our assumptions and their sources; we also recommend independent advice.', 'es' => 'El concepto tiene ventajas reales —una silueta singular, una construcción prefabricada rápida y una buena eficiencia energética—, pero ninguna rentabilidad está garantizada: el resultado depende de la ubicación, la gestión, la demanda y los costes. El estudio de inversión expone nuestras hipótesis y sus fuentes; recomendamos también el consejo de un asesor independiente.']
        ),
        $q(
            ['fr' => 'Comment les A-Frame se comportent-elles en location courte durée ?', 'ar' => 'ما أداء منازل A-Frame في الكراء قصير المدة؟', 'en' => 'How do A-frames perform as short-term rentals?', 'es' => '¿Cómo funcionan las A-Frame en alquiler de corta estancia?'],
            ['fr' => 'Les hébergements singuliers en pleine nature attirent l’attention sur les plateformes de réservation, mais nous ne publions pas de taux d’occupation ni de revenus non vérifiés. Les hypothèses d’exploitation et leurs sources sont présentées dans l’étude d’investissement.', 'ar' => 'تجذب الإقامات المميّزة في قلب الطبيعة الانتباه على منصّات الحجز، لكننا لا ننشر نسب ملء أو مداخيل غير موثّقة. تُعرض فرضيات الاستغلال ومصادرها في دراسة الاستثمار.', 'en' => 'Distinctive nature stays stand out on booking platforms, but we do not publish occupancy rates or income that have not been verified. The operating assumptions and their sources are presented in the investment study.', 'es' => 'Los alojamientos singulares en plena naturaleza destacan en las plataformas de reserva, pero no publicamos tasas de ocupación ni ingresos no verificados. Las hipótesis de explotación y sus fuentes se presentan en el estudio de inversión.']
        ),
        $q(
            ['fr' => 'Comment recevoir le guide investisseur ?', 'ar' => 'كيف أتوصّل بدليل الاستثمار؟', 'en' => 'How can I receive the investment guide?', 'es' => '¿Cómo recibo la guía de inversión?'],
            ['fr' => 'Cliquez sur « Télécharger le guide investisseur », remplissez le court formulaire et le téléchargement s’ouvre immédiatement. Vous pouvez aussi le recevoir par e-mail.', 'ar' => 'انقر على « حمّل دليل الاستثمار »، واملأ الاستمارة القصيرة، فيبدأ التحميل فورًا. ويمكنك أيضًا التوصّل به عبر البريد الإلكتروني.', 'en' => 'Click “Download Investment Guide”, fill in the short form and the download opens immediately. You can also receive it by email.', 'es' => 'Haga clic en «Descargar la guía de inversión», complete el breve formulario y la descarga se abrirá al instante. También puede recibirla por correo electrónico.']
        ),
        $q(
            ['fr' => 'Puis-je planifier un rendez-vous ?', 'ar' => 'هل يمكنني حجز موعد؟', 'en' => 'Can I schedule a meeting?', 'es' => '¿Puedo programar una reunión?'],
            ['fr' => 'Bien sûr. Choisissez « Prendre rendez-vous » ou écrivez-nous sur WhatsApp : nous vous recevons à Marrakech ou organisons une visioconférence.', 'ar' => 'بالطبع. اختر « احجز موعدًا » أو راسلنا عبر واتساب: نستقبلك في مراكش أو ننظّم اتصالًا مرئيًا.', 'en' => 'Of course. Choose “Book a Meeting” or message us on WhatsApp — we can meet in Marrakech or by video call.', 'es' => 'Por supuesto. Elija «Reservar una reunión» o escríbanos por WhatsApp: le recibimos en Marrakech o organizamos una videollamada.']
        ),
    ],

    'service' => [
        'wooden-construction' => [
            $q(
                ['fr' => 'Combien de temps dure une construction bois ?', 'ar' => 'كم تستغرق مدة البناء بالخشب؟', 'en' => 'How long does a wooden build take?', 'es' => '¿Cuánto dura una construcción en madera?'],
                ['fr' => 'La préfabrication en atelier raccourcit le chantier par rapport à une construction traditionnelle. La durée exacte dépend de la surface, du site et des autorisations ; elle est précisée dans le devis.', 'ar' => 'يقلّص التصنيع المسبق في الورشة مدة الورش مقارنة بالبناء التقليدي. وتتوقّف المدة الدقيقة على المساحة والموقع والتراخيص، وتُحدَّد في عرض السعر.', 'en' => 'Workshop prefabrication shortens the build compared with traditional construction. The exact duration depends on the floor area, the site and permits, and is specified in the quotation.', 'es' => 'La prefabricación en taller acorta la obra frente a la construcción tradicional. La duración exacta depende de la superficie, el terreno y los permisos, y se indica en el presupuesto.']
            ),
            $q(
                ['fr' => 'Comment le bois est-il protégé ?', 'ar' => 'كيف تتمّ حماية الخشب؟', 'en' => 'How is the wood protected?', 'es' => '¿Cómo se protege la madera?'],
                ['fr' => 'Par le choix d’essences adaptées, des traitements appropriés, une conception qui éloigne l’eau et le soleil direct, et un entretien simple et régulier des finitions extérieures.', 'ar' => 'باختيار أنواع خشب ملائمة ومعالجات مناسبة وتصميم يُبعد الماء وأشعة الشمس المباشرة، وبصيانة بسيطة ومنتظمة للتشطيبات الخارجية.', 'en' => 'Through suitable species, appropriate treatments, design details that keep water and direct sun away, and simple, regular maintenance of exterior finishes.', 'es' => 'Mediante especies adecuadas, tratamientos apropiados, un diseño que aleja el agua y el sol directo, y un mantenimiento sencillo y regular de los acabados exteriores.']
            ),
        ],
        'a-frame' => [
            $q(
                ['fr' => 'Peut-on vivre toute l’année dans une maison A-Frame ?', 'ar' => 'هل يمكن العيش طوال السنة في منزل A-Frame؟', 'en' => 'Can you live in an A-frame house all year round?', 'es' => '¿Se puede vivir todo el año en una casa A-Frame?'],
                ['fr' => 'Oui. Bien isolée et ventilée, une maison A-Frame offre un bon confort été comme hiver. Nous adaptons l’enveloppe et les ouvertures au climat du site.', 'ar' => 'نعم. فمنزل A-Frame المعزول والمهوّى جيدًا يوفّر راحة جيدة صيفًا وشتاءً. ونكيّف الغلاف والفتحات مع مناخ الموقع.', 'en' => 'Yes. Well insulated and ventilated, an A-frame house is comfortable in summer and winter. We adapt the envelope and openings to the local climate.', 'es' => 'Sí. Bien aislada y ventilada, una casa A-Frame es confortable en verano e invierno. Adaptamos la envolvente y las aberturas al clima del lugar.']
            ),
            $q(
                ['fr' => 'Les plans peuvent-ils être personnalisés ?', 'ar' => 'هل يمكن تخصيص التصاميم؟', 'en' => 'Can the plans be customised?', 'es' => '¿Se pueden personalizar los planos?'],
                ['fr' => 'Oui : dimensions, nombre de niveaux, mezzanine, terrasses, finitions et équipements sont définis avec vous.', 'ar' => 'نعم: الأبعاد وعدد الطوابق والميزانين والشرفات والتشطيبات والتجهيزات تُحدَّد معكم.', 'en' => 'Yes: dimensions, number of levels, mezzanine, terraces, finishes and equipment are defined with you.', 'es' => 'Sí: dimensiones, número de niveles, altillo, terrazas, acabados y equipamiento se definen con usted.']
            ),
            $q(
                ['fr' => 'Les cabanes A-Frame conviennent-elles à un projet touristique ?', 'ar' => 'هل تلائم أكواخ A-Frame مشروعًا سياحيًا؟', 'en' => 'Are A-frame cabins suitable for a tourism project?', 'es' => '¿Son adecuadas las cabañas A-Frame para un proyecto turístico?'],
                ['fr' => 'Leur forme iconique, leur confort et leur rapidité d’installation en font un choix apprécié pour les écolodges et retraites nature. Nous vous accompagnons dès la conception.', 'ar' => 'شكلها الأيقوني وراحتها وسرعة تركيبها تجعلها خيارًا مرغوبًا للنُّزل البيئية والملاذات في الطبيعة. ونرافقكم منذ مرحلة التصميم.', 'en' => 'Their iconic shape, comfort and speed of installation make them a popular choice for eco-lodges and nature retreats. We support you from the design stage.', 'es' => 'Su forma icónica, su confort y su rapidez de montaje las convierten en una opción apreciada para ecolodges y refugios en la naturaleza. Le acompañamos desde el diseño.']
            ),
        ],
        'pools' => [
            $q(
                ['fr' => 'Rénovez-vous les piscines existantes ?', 'ar' => 'هل تجدّدون المسابح الموجودة؟', 'en' => 'Do you renovate existing pools?', 'es' => '¿Renuevan piscinas existentes?'],
                ['fr' => 'Oui : revêtements, margelles, étanchéité, filtration, éclairage et abords peuvent être remis à neuf.', 'ar' => 'نعم: يمكن تجديد التكسيات والحواف والعزل المائي والترشيح والإضاءة والمحيط.', 'en' => 'Yes: linings, copings, waterproofing, filtration, lighting and surroundings can all be renewed.', 'es' => 'Sí: revestimientos, coronaciones, impermeabilización, filtración, iluminación y entorno pueden renovarse.']
            ),
            $q(
                ['fr' => 'Comment limiter la consommation d’eau et d’énergie ?', 'ar' => 'كيف يمكن الحدّ من استهلاك الماء والطاقة؟', 'en' => 'How can water and energy use be reduced?', 'es' => '¿Cómo se reduce el consumo de agua y energía?'],
                ['fr' => 'Par une filtration performante, une couverture du bassin, une pompe à vitesse variable et une implantation qui limite l’évaporation.', 'ar' => 'عبر ترشيح عالي الأداء وغطاء للحوض ومضخّة بسرعة متغيّرة وموقع يحدّ من التبخّر.', 'en' => 'With efficient filtration, a pool cover, a variable-speed pump and a layout that limits evaporation.', 'es' => 'Con una filtración eficiente, una cubierta para la piscina, una bomba de velocidad variable y una implantación que limite la evaporación.']
            ),
        ],
        'solar' => [
            $q(
                ['fr' => 'Faut-il des batteries ?', 'ar' => 'هل البطاريات ضرورية؟', 'en' => 'Do I need batteries?', 'es' => '¿Hacen falta baterías?'],
                ['fr' => 'Pas toujours. Elles sont utiles sur un site isolé ou pour consommer le soir l’énergie produite en journée. L’étude de vos besoins permet de trancher.', 'ar' => 'ليس دائمًا. فهي مفيدة في موقع معزول أو لاستهلاك الطاقة المنتَجة نهارًا خلال المساء. وتسمح دراسة احتياجاتكم بالحسم.', 'en' => 'Not always. They are useful on an off-grid site, or to use in the evening the energy produced during the day. The needs assessment settles the question.', 'es' => 'No siempre. Son útiles en un lugar aislado o para consumir por la noche la energía producida durante el día. El estudio de sus necesidades permite decidir.']
            ),
            $q(
                ['fr' => 'Peut-on poser des panneaux sur un toit A-Frame ?', 'ar' => 'هل يمكن تركيب الألواح على سقف A-Frame؟', 'en' => 'Can panels be fitted to an A-frame roof?', 'es' => '¿Se pueden colocar paneles en un tejado A-Frame?'],
                ['fr' => 'Oui, si l’orientation s’y prête. La forte pente du toit demande des fixations adaptées ; sinon, une installation au sol est une bonne alternative.', 'ar' => 'نعم، إذا كان الاتجاه مناسبًا. ويتطلّب الميل الكبير للسقف تثبيتًا ملائمًا، وإلا فالتركيب على الأرض بديل جيد.', 'en' => 'Yes, if the orientation is right. The steep pitch needs suitable fixings; otherwise a ground installation is a good alternative.', 'es' => 'Sí, si la orientación lo permite. La fuerte pendiente exige fijaciones adecuadas; si no, una instalación en suelo es una buena alternativa.']
            ),
        ],
        'landscaping' => [
            $q(
                ['fr' => 'Quelles plantes choisir sous le climat de Marrakech ?', 'ar' => 'ما النباتات المناسبة لمناخ مراكش؟', 'en' => 'Which plants suit the Marrakech climate?', 'es' => '¿Qué plantas convienen al clima de Marrakech?'],
                ['fr' => 'Des espèces adaptées à la chaleur et peu gourmandes en eau : oliviers, agrumes, plantes méditerranéennes et graminées. Nous composons une palette selon votre terrain et l’entretien souhaité.', 'ar' => 'أنواع تتحمّل الحرارة وقليلة الاستهلاك للماء: الزيتون والحوامض والنباتات المتوسطية والنجيليات. ونركّب تشكيلة حسب أرضكم ومستوى الصيانة المرغوب.', 'en' => 'Heat-tolerant, water-wise species: olive and citrus trees, Mediterranean plants and grasses. We compose a palette based on your site and the level of upkeep you want.', 'es' => 'Especies tolerantes al calor y con poco consumo de agua: olivos, cítricos, plantas mediterráneas y gramíneas. Componemos una paleta según su terreno y el mantenimiento deseado.']
            ),
            $q(
                ['fr' => 'Proposez-vous l’entretien des jardins ?', 'ar' => 'هل تقدّمون خدمة صيانة الحدائق؟', 'en' => 'Do you offer garden maintenance?', 'es' => '¿Ofrecen mantenimiento de jardines?'],
                ['fr' => 'Oui, avec des passages réguliers : taille, contrôle de l’irrigation, renouvellement des plantations et conseils saisonniers.', 'ar' => 'نعم، بزيارات منتظمة: التقليم ومراقبة الري وتجديد النباتات ونصائح موسمية.', 'en' => 'Yes, with regular visits: pruning, irrigation checks, replanting and seasonal advice.', 'es' => 'Sí, con visitas regulares: poda, control del riego, renovación de plantas y consejos de temporada.']
            ),
        ],
        'outdoor-living' => [
            $q(
                ['fr' => 'Quel matériau choisir pour une terrasse ?', 'ar' => 'ما المادة المناسبة للشرفة؟', 'en' => 'Which material is best for a terrace?', 'es' => '¿Qué material elegir para una terraza?'],
                ['fr' => 'Bois, pierre ou composite : le choix dépend de l’usage, de l’exposition et de l’entretien souhaité. Nous vous conseillons selon votre projet.', 'ar' => 'خشب أو حجر أو مواد مركّبة: يتوقّف الاختيار على الاستعمال والتعرّض للشمس ومستوى الصيانة المرغوب. ونقدّم لكم النصح حسب مشروعكم.', 'en' => 'Wood, stone or composite: the choice depends on use, exposure and the upkeep you want. We advise you based on your project.', 'es' => 'Madera, piedra o composite: la elección depende del uso, la exposición y el mantenimiento deseado. Le asesoramos según su proyecto.']
            ),
            $q(
                ['fr' => 'Réalisez-vous des pergolas sur mesure ?', 'ar' => 'هل تنجزون برجولات حسب الطلب؟', 'en' => 'Do you build bespoke pergolas?', 'es' => '¿Construyen pérgolas a medida?'],
                ['fr' => 'Oui, en bois, dimensionnées pour votre espace, avec différentes options d’ombrage.', 'ar' => 'نعم، من الخشب، بمقاسات تناسب فضاءكم، مع خيارات مختلفة للتظليل.', 'en' => 'Yes, in timber, sized for your space, with different shading options.', 'es' => 'Sí, de madera, dimensionadas para su espacio y con distintas opciones de sombra.']
            ),
        ],
    ],
];
