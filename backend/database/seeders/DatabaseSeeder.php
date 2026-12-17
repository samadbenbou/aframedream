<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seeds configuration and editorial content only. No leads, clients, downloads or financial records are
     * fabricated — every CRM / ERP figure in the dashboard comes from real activity.
     */
    public function run(): void
    {
        $this->call([
            SettingsSeeder::class,      // contact, social, company, documents, SEO settings
            ContentSeeder::class,       // pages, services, FAQs, collections (4 languages)
            MediaSeeder::class,         // the owner's visuals → media library + empty image fields
            AdminUserSeeder::class,     // first administrator from ADMIN_EMAIL / ADMIN_PASSWORD
        ]);
    }
}
