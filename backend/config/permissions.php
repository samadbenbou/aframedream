<?php

/*
 * Role-based access control for the admin dashboard.
 * Abilities are checked with $user->hasAbility('crm.manage') and the `ability:` route middleware,
 * and are exposed to the frontend via GET /api/v1/auth/me (user.abilities).
 */
return [
    'abilities' => [
        'dashboard.view' => 'View dashboard overview',
        'planning.use' => 'Use the shared calendar and own tasks',
        'planning.manage' => 'See and edit the tasks and shared events of everyone',
        'crm.view' => 'View leads, clients and client projects',
        'crm.manage' => 'Create / edit / delete leads, clients and client projects',
        'crm.export' => 'Export leads to CSV',
        'quotes.view' => 'View quotations',
        'quotes.manage' => 'Create / edit quotations',
        'invoices.view' => 'View invoices and payments',
        'invoices.manage' => 'Create / edit invoices and record payments',
        'purchases.view' => 'View suppliers and supplier invoices',
        'purchases.manage' => 'Create / edit suppliers and supplier invoices, and record payments made',
        'expenses.view' => 'View expenses and their receipts',
        'expenses.manage' => 'Record expenses, answer refund requests and pay staff back',
        'accounting.view' => 'View the accounts and export the journal',
        'team.view' => 'View staff records, including pay and identity details',
        'team.manage' => 'Create / edit / delete staff records',
        'cms.manage' => 'Manage website content (pages, services, projects, blog, FAQ, gallery, media)',
        'guides.manage' => 'Manage investment guide PDFs and view download statistics',
        'messages.use' => 'Exchange private messages with colleagues',
        'tickets.manage' => 'Answer and manage support tickets',
        'contracts.view' => 'View client and supplier contracts',
        'contracts.manage' => 'Write contracts and send them for signature',
        'chat.use' => 'Answer live-chat conversations',
        'settings.manage' => 'Edit company, contact, social and document settings',
        'users.manage' => 'Manage staff accounts and roles',
    ],

    'roles' => [
        'admin' => ['*'],
        'manager' => [
            'dashboard.view', 'planning.use', 'planning.manage', 'messages.use', 'tickets.manage', 'crm.view', 'crm.manage', 'crm.export', 'quotes.view', 'quotes.manage', 'invoices.view',
            'invoices.manage', 'purchases.view', 'purchases.manage', 'expenses.view', 'expenses.manage', 'accounting.view', 'team.view', 'team.manage', 'contracts.view', 'contracts.manage',
            'cms.manage', 'guides.manage', 'chat.use', 'settings.manage',
        ],
        'sales' => ['dashboard.view', 'planning.use', 'messages.use', 'tickets.manage', 'crm.view', 'crm.manage', 'crm.export', 'quotes.view', 'quotes.manage', 'invoices.view', 'purchases.view', 'contracts.view', 'contracts.manage', 'chat.use', 'guides.manage'],
        'marketing' => ['dashboard.view', 'planning.use', 'messages.use', 'crm.view', 'crm.export', 'cms.manage', 'guides.manage', 'chat.use'],
        'accountant' => ['dashboard.view', 'planning.use', 'messages.use', 'crm.view', 'quotes.view', 'quotes.manage', 'invoices.view', 'invoices.manage', 'purchases.view', 'purchases.manage', 'expenses.view', 'expenses.manage', 'accounting.view', 'team.view', 'contracts.view'],
        'hr' => ['dashboard.view', 'planning.use', 'messages.use', 'team.view', 'team.manage'],
        'editor' => ['dashboard.view', 'planning.use', 'messages.use', 'cms.manage', 'guides.manage'],
    ],
];
