<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

/**
 * Creates the first administrator from ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME (idempotent).
 * If ADMIN_PASSWORD is empty a strong random password is generated and printed once.
 */
class AdminUserSeeder extends Seeder
{
    public function run(): void
    {
        $email = mb_strtolower((string) env('ADMIN_EMAIL', 'admin@aframedream.ma'));
        if (User::query()->where('email', $email)->exists()) {
            $this->command?->info("Administrator {$email} already exists — unchanged.");

            return;
        }

        $password = (string) env('ADMIN_PASSWORD', '');
        $generated = $password === '';
        if ($generated) {
            $password = Str::password(20, symbols: false);
        }

        User::create([
            'name' => (string) env('ADMIN_NAME', 'A-FRAME DREAM Admin'),
            'email' => $email,
            'password' => $password,
            'role' => 'admin',
            'locale' => 'fr',
            'is_active' => true,
            'notify_new_leads' => true,
            'email_verified_at' => now(),
        ]);

        $this->command?->info("Administrator created: {$email}");
        if ($generated) {
            $this->command?->warn("Generated password (shown once — change it after first login): {$password}");
        }
    }
}
