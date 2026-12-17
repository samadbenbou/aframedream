<?php

namespace Database\Seeders;

use App\Models\Setting;
use App\Support\Cms\CmsCache;
use App\Support\Cms\SettingKeys;
use Illuminate\Database\Seeder;

class SettingsSeeder extends Seeder
{
    /**
     * Seeds every whitelisted setting with its default value. Existing values are preserved, so the seeder
     * can be re-run safely in production (php artisan db:seed --class=SettingsSeeder) without overwriting edits.
     */
    public function run(): void
    {
        $defaults = require __DIR__.'/content/settings.php';

        foreach (SettingKeys::definitions() as $key => [$group, $translatable, $public]) {
            $existing = Setting::query()->where('key', $key)->first();
            if ($existing) {
                $existing->update(['group' => $group, 'is_translatable' => $translatable, 'is_public' => $public]);

                continue;
            }
            Setting::create([
                'key' => $key,
                'group' => $group,
                'value' => $defaults[$key] ?? null,
                'is_translatable' => $translatable,
                'is_public' => $public,
            ]);
        }

        CmsCache::bump();
    }
}
