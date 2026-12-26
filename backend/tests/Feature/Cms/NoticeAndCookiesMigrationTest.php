<?php

namespace Tests\Feature\Cms;

use App\Models\PageSection;
use App\Models\Setting;
use App\Support\Cms\CmsCache;
use Database\Seeders\ContentSeeder;
use Database\Seeders\SettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class NoticeAndCookiesMigrationTest extends TestCase
{
    use RefreshDatabase;

    public function test_an_existing_site_gets_the_notice_and_the_new_cookie_text(): void
    {
        $this->seed([SettingsSeeder::class, ContentSeeder::class]);
        $migration = require database_path('migrations/2026_12_26_001100_add_notice_and_cookie_choice.php');
        // The site as it was: old cookie paragraph in French, English rewritten by the owner, booking as a section.
        Setting::query()->where('group', 'notice')->delete();
        Setting::put('privacy.version', '2026-12-01', 'general');
        $privacy = PageSection::query()->where('page', 'privacy')->where('key', 'content')->firstOrFail();
        $content = $privacy->content;
        $old = 'Le site utilise uniquement des cookies strictement nécessaires (session et sécurité des formulaires) et mémorise votre choix de langue dans votre navigateur. Aucun cookie publicitaire n’est utilisé.';
        $content['fr']['body'] = "## 10. Cookies\n$old";
        $content['en']['body'] = 'Our own words';
        $privacy->update(['content' => $content, 'data' => ['version' => '2026-12-01'] + $privacy->data]);
        PageSection::query()->create(['page' => 'investment', 'key' => 'booking', 'content' => ['fr' => ['title' => 'RDV']], 'data' => [], 'sort_order' => 99, 'is_active' => true, 'published_locales' => ['fr']]);

        $migration->up();
        $migration->up(); // running it again changes nothing

        $this->getJson('/api/v1/site?locale=en')->assertOk()
            ->assertJsonPath('data.notice.title', 'Free investment guide')
            ->assertJsonPath('data.notice.target', 'guide')
            ->assertJsonPath('data.forms.privacy_version', '2026-12-26');
        $this->assertStringContainsString('Calendly', $privacy->refresh()->content['fr']['body']);
        $this->assertSame('Our own words', $privacy->content['en']['body']);
        $this->assertSame('2026-12-26', $privacy->data['version']);
        $this->assertNotContains('booking', $this->getJson('/api/v1/pages/investment?locale=fr')->json('data.order'));
    }

    public function test_no_title_hides_the_notice(): void
    {
        $this->seed(SettingsSeeder::class);
        Setting::put('notice.title', ['fr' => null, 'ar' => null, 'en' => null, 'es' => null], 'notice', true);
        CmsCache::bump();
        $this->getJson('/api/v1/site?locale=fr')->assertOk()->assertJsonPath('data.notice', null);
    }
}
