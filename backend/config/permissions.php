<?php

/*
 * Role-based access control for the admin dashboard.
 * Abilities are checked with $user->hasAbility('crm.manage') and the `ability:` route middleware,
 * and are exposed to the frontend via GET /api/v1/auth/me (user.abilities).
 */
return [
    'abilities' => [
        'dashboard.view' => 'View dashboard overview',
        'crm.view' => 'View leads, clients and client projects',
        'crm.manage' => 'Create / edit / delete leads, clients and client projects',
        'crm.export' => 'Export leads to CSV',
        'quotes.view' => 'View quotations',
        'quotes.manage' => 'Create / edit quotations',
        'invoices.view' => 'View invoices and payments',
        'invoices.manage' => 'Create / edit invoices and record payments',
        'cms.manage' => 'Manage website content (pages, services, projects, blog, FAQ, gallery, media)',
        'guides.manage' => 'Manage investment guide PDFs and view download statistics',
        'chat.use' => 'Answer live-chat conversations',
        'settings.manage' => 'Edit company, contact, social and document settings',
        'users.manage' => 'Manage staff accounts and roles',
    ],

    'roles' => [
        'admin' => ['*'],
        'manager' => [
            'dashboard.view', 'crm.view', 'crm.manage', 'crm.export', 'quotes.view', 'quotes.manage', 'invoices.view',
            'invoices.manage', 'cms.manage', 'guides.manage', 'chat.use', 'settings.manage',
        ],
        'sales' => ['dashboard.view', 'crm.view', 'crm.manage', 'crm.export', 'quotes.view', 'quotes.manage', 'invoices.view', 'chat.use', 'guides.manage'],
        'accountant' => ['dashboard.view', 'crm.view', 'quotes.view', 'quotes.manage', 'invoices.view', 'invoices.manage'],
        'editor' => ['dashboard.view', 'cms.manage', 'guides.manage'],
    ],
];
