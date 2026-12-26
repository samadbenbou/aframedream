<?php

/*
 * Account numbers written in the accounting export, from the Moroccan general chart of accounts (CGNC).
 * They are a starting point: the accountant has the last word. 3497 is a waiting account, for what has no
 * clear place and must be sorted by hand.
 */
return [
    'accounts' => [
        'clients' => '3421', 'suppliers' => '4411', 'staff' => '4438', 'sales' => '7124', 'vat_collected' => '4455', 'vat_recoverable' => '34552',
        'bank' => '5141', 'cash' => '5161',
    ],
    'expense_categories' => [
        'materials' => '6121', 'tools' => '6125', 'fuel' => '6122', 'travel' => '6143', 'meals' => '6143', 'transport' => '6142', 'rent' => '6131', 'utilities' => '6125',
        'repairs' => '6133', 'insurance' => '6134', 'fees' => '6136', 'marketing' => '6144', 'telecom' => '6145', 'bank' => '6147', 'taxes' => '6167',
        'salaries' => '6171', 'social' => '6174', 'other' => '3497',
    ],
    'supplier_categories' => [
        'wood' => '6121', 'materials' => '6121', 'pool' => '6121', 'solar' => '6121', 'plants' => '6121', 'equipment' => '6125', 'subcontractor' => '6126',
        'carpentry' => '6126', 'metalwork' => '6126', 'masonry' => '6126', 'plumbing_electricity' => '6126',
        'transport' => '6142', 'services' => '6136', 'other' => '3497',
    ],
];
