<?php

namespace Tests\Feature\Cms;

use App\Models\Faq;
use App\Models\Setting;
use Database\Seeders\ContentSeeder;
use Database\Seeders\SettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class PhoneNumberMigrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_an_existing_site_gets_the_new_number_and_keeps_its_own_content(): void
    {
        $this->seed([SettingsSeeder::class, ContentSeeder::class]);
        $migration = require database_path('migrations/2026_12_26_000100_replace_phone_number.php');
        $migration->down(); // the content as it was before
        Setting::put('contact.address', ['fr' => 'Adresse modifiée'], 'contact', true);
        $this->getJson('/api/v1/site?locale=fr')->assertJsonPath('data.contact.whatsapp_url', 'https://wa.me/212604537295');

        $migration->up();

        $this->getJson('/api/v1/site?locale=fr')->assertOk()
            ->assertJsonPath('data.contact.phone', '+212627204690')
            ->assertJsonPath('data.contact.phone_display', '+212 627-204690')
            ->assertJsonPath('data.contact.whatsapp_url', 'https://wa.me/212627204690')
            ->assertJsonPath('data.contact.address', 'Adresse modifiée');
        $this->assertTrue(Faq::query()->get()->contains(fn (Faq $f) => str_contains((string) $f->tr('answer', 'fr'), '+212 627-204690')));
        foreach (['settings', 'page_sections', 'faqs'] as $table) {
            $this->assertStringNotContainsString('537295', DB::table($table)->get()->toJson());
        }
    }
}
