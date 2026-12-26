<?php

/*
 * Default values for the editable settings (whitelist + metadata in App\Support\Cms\SettingKeys).
 * Legal identifiers are intentionally empty: the owner fills them in Settings → Company before issuing invoices.
 */
return [
    // Contact
    'contact.email' => 'contact@aframedream.ma',
    'contact.phone' => '+212627204690',
    'contact.phone_display' => '+212 627-204690',
    'contact.whatsapp' => '212627204690',
    'contact.address' => [
        'fr' => 'Gueliz, Marrakech 40000, Maroc',
        'ar' => 'جيليز، مراكش 40000، المغرب',
        'en' => 'Gueliz, Marrakech 40000, Morocco',
        'es' => 'Gueliz, Marrakech 40000, Marruecos',
    ],
    'contact.map_url' => 'https://www.google.com/maps/search/?api=1&query=Gueliz%2C%20Marrakech%2040000%2C%20Morocco',
    // Opening hours are not known yet — enter them in Admin → Settings → Contact (left empty so nothing is invented).
    'contact.opening_hours' => ['fr' => null, 'ar' => null, 'en' => null, 'es' => null],
    // Online booking page linked from the owner's reference site (aframedream.framer.website). Clear it in Settings if unused.
    'contact.booking_url' => 'https://calendly.com/myaframedream/a-frame-investing',

    // Social: the same name on each network, given by the owner on 2026-12-26
    'social.handle' => '@aframedreamma',
    'social.instagram' => 'https://www.instagram.com/aframedreamma/',
    'social.tiktok' => 'https://www.tiktok.com/@aframedreamma',
    'social.youtube' => 'https://www.youtube.com/@aframedreamma',
    'social.facebook' => 'https://www.facebook.com/aframedreamma',
    'social.linkedin' => 'https://www.linkedin.com/company/aframedreamma',

    // Announcement above the website header
    'notice.title' => [
        'fr' => 'Guide investisseur gratuit',
        'ar' => 'دليل المستثمر مجانًا',
        'en' => 'Free investment guide',
        'es' => 'Guía de inversión gratuita',
    ],
    'notice.text' => [
        'fr' => 'Le projet, les étapes et les coûts estimés, en PDF.',
        'ar' => 'المشروع ومراحله والتكاليف التقديرية، بصيغة PDF.',
        'en' => 'The project, its stages and estimated costs, in PDF.',
        'es' => 'El proyecto, sus etapas y los costes estimados, en PDF.',
    ],
    'notice.button' => ['fr' => 'Recevoir', 'ar' => 'احصل عليه', 'en' => 'Get it', 'es' => 'Recibir'],
    'notice.target' => 'guide',

    // Company
    'company.name' => 'A-FRAME DREAM',
    'company.tagline' => [
        'fr' => 'Architecture, construction bois et art de vivre en extérieur',
        'ar' => 'العمارة، البناء بالخشب وفن العيش في الهواء الطلق',
        'en' => 'Architecture, Wooden Construction & Outdoor Living',
        'es' => 'Arquitectura, construcción en madera y vida al aire libre',
    ],
    'company.description' => [
        'fr' => 'Basée à Marrakech, A-FRAME DREAM conçoit et réalise des espaces en bois inspirés par la nature : maisons et cabanes A-Frame, structures bois, piscines, jardins et aménagements extérieurs.',
        'ar' => 'انطلاقًا من مراكش، تصمّم A-FRAME DREAM وتنجز فضاءات خشبية مستوحاة من الطبيعة: منازل وأكواخ A-Frame، هياكل خشبية، مسابح، حدائق وتهيئة المساحات الخارجية.',
        'en' => 'Based in Marrakech, A-FRAME DREAM designs and builds nature-inspired wooden spaces: A-frame houses and cabins, timber structures, swimming pools, gardens and outdoor living areas.',
        'es' => 'Con sede en Marrakech, A-FRAME DREAM diseña y construye espacios de madera inspirados en la naturaleza: casas y cabañas A-Frame, estructuras de madera, piscinas, jardines y espacios exteriores.',
    ],
    'company.legal_name' => 'A-FRAME DREAM',
    'company.legal_form' => null,
    'company.capital' => null,
    'company.ice' => null,
    'company.rc' => null,
    'company.if' => null,
    'company.patente' => null,
    'company.cnss' => null,
    'company.address' => 'Gueliz, Marrakech 40000, Maroc',
    'company.bank_name' => null,
    'company.bank_rib' => null,
    'company.bank_swift' => null,

    // Documents (quotations / invoices)
    'documents.currency' => 'MAD',
    'documents.tax_rate' => 20,
    'documents.quote_validity_days' => 30,
    'documents.payment_terms_days' => 30,
    'documents.quote_terms' => [
        'fr' => "Devis valable 30 jours à compter de sa date d'émission. Les travaux débutent après acceptation écrite du devis et versement de l'acompte convenu. Toute prestation non mentionnée fera l'objet d'un devis complémentaire.",
        'ar' => 'هذا العرض صالح لمدة 30 يومًا من تاريخ إصداره. تنطلق الأشغال بعد القبول الكتابي للعرض ودفع التسبيق المتفق عليه. كل خدمة غير مذكورة تكون موضوع عرض سعر إضافي.',
        'en' => 'This quotation is valid for 30 days from its date of issue. Work begins after written acceptance of the quotation and payment of the agreed deposit. Any service not listed will be subject to an additional quotation.',
        'es' => 'Presupuesto válido durante 30 días a partir de su fecha de emisión. Los trabajos comienzan tras la aceptación por escrito del presupuesto y el pago del anticipo acordado. Cualquier prestación no mencionada será objeto de un presupuesto adicional.',
    ],
    'documents.invoice_terms' => [
        'fr' => 'Paiement à 30 jours à compter de la date de facture, par virement bancaire. En cas de retard de paiement, des pénalités peuvent être appliquées conformément à la loi 32-10.',
        'ar' => 'الأداء داخل أجل 30 يومًا من تاريخ الفاتورة عبر تحويل بنكي. في حالة التأخر في الأداء، يمكن تطبيق غرامات وفقًا للقانون 32-10.',
        'en' => 'Payment due within 30 days of the invoice date, by bank transfer. Late payment may incur penalties in accordance with Moroccan Law 32-10.',
        'es' => 'Pago a 30 días desde la fecha de factura, por transferencia bancaria. Los retrasos en el pago pueden conllevar penalizaciones conforme a la ley marroquí 32-10.',
    ],
    'documents.footer_note' => [
        'fr' => 'A-FRAME DREAM — Gueliz, Marrakech 40000, Maroc — contact@aframedream.ma — +212 627-204690',
        'ar' => 'A-FRAME DREAM — جيليز، مراكش 40000، المغرب — contact@aframedream.ma — +212 627-204690',
        'en' => 'A-FRAME DREAM — Gueliz, Marrakech 40000, Morocco — contact@aframedream.ma — +212 627-204690',
        'es' => 'A-FRAME DREAM — Gueliz, Marrakech 40000, Marruecos — contact@aframedream.ma — +212 627-204690',
    ],

    // Privacy & SEO
    'privacy.version' => '2026-12-26',
    'seo.default_title' => [
        'fr' => 'A-FRAME DREAM — Construction bois, maisons A-Frame et aménagement extérieur à Marrakech',
        'ar' => 'A-FRAME DREAM — البناء بالخشب ومنازل A-Frame وتهيئة المساحات الخارجية في مراكش',
        'en' => 'A-FRAME DREAM — Wooden Construction, A-Frame Houses & Outdoor Living in Marrakech',
        'es' => 'A-FRAME DREAM — Construcción en madera, casas A-Frame y espacios exteriores en Marrakech',
    ],
    'seo.default_description' => [
        'fr' => 'Construction bois, maisons et cabanes A-Frame, piscines, jardins et aménagements extérieurs au Maroc. Découvrez aussi notre projet d’hébergement touristique nature entre Marrakech et Essaouira.',
        'ar' => 'البناء بالخشب، منازل وأكواخ A-Frame، المسابح، الحدائق وتهيئة المساحات الخارجية في المغرب. اكتشفوا أيضًا مشروعنا للإيواء السياحي في قلب الطبيعة بين مراكش والصويرة.',
        'en' => 'Wooden construction, A-frame houses and cabins, swimming pools, gardens and outdoor living in Morocco. Discover our nature-inspired tourism accommodation project between Marrakech and Essaouira.',
        'es' => 'Construcción en madera, casas y cabañas A-Frame, piscinas, jardines y espacios exteriores en Marruecos. Descubra también nuestro proyecto de alojamiento turístico en plena naturaleza entre Marrakech y Esauira.',
    ],
    'seo.og_image' => null,
];
