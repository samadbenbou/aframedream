<?php

namespace Tests\Feature\Cms;

use App\Models\Faq;
use App\Models\PageSection;
use App\Models\Service;
use App\Models\Setting;
use App\Models\User;
use Database\Seeders\ContentSeeder;
use Database\Seeders\SettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AdminCmsTest extends TestCase
{
    use RefreshDatabase;

    private function editor(string $role = 'editor'): User
    {
        $user = User::factory()->role($role)->create();
        $this->actingAs($user);

        return $user;
    }

    public function test_cms_endpoints_require_authentication_and_cms_permission(): void
    {
        $this->getJson('/api/v1/admin/services')->assertUnauthorized();
        $this->postJson('/api/v1/admin/media', [])->assertUnauthorized();

        $this->editor('accountant');
        $this->getJson('/api/v1/admin/services')->assertForbidden();
        $this->postJson('/api/v1/admin/services', ['title' => ['fr' => 'X']])->assertForbidden();
        $this->getJson('/api/v1/admin/pages/home')->assertForbidden();
    }

    public function test_service_crud_with_localized_slugs_and_publication_rules(): void
    {
        $this->editor();

        // A language cannot be published without a title in that language
        $this->postJson('/api/v1/admin/services', [
            'title' => ['fr' => 'Pergolas bioclimatiques'],
            'status' => 'published',
            'published_locales' => ['fr', 'en'],
        ])->assertUnprocessable();

        $id = $this->postJson('/api/v1/admin/services', [
            'title' => ['fr' => 'Pergolas bioclimatiques', 'en' => 'Bioclimatic pergolas', 'ar' => 'برجولات بيومناخية'],
            'excerpt' => ['fr' => 'Ombre et ventilation.'],
            'benefits' => ['fr' => ['Ombre', 'Confort']],
            'features' => ['fr' => [['title' => 'Lames orientables', 'text' => 'Réglage de la lumière.']]],
            'icon' => 'sun',
            'status' => 'published',
            'published_locales' => ['fr', 'en', 'ar'],
        ])->assertCreated()
            ->assertJsonPath('data.slug.fr', 'pergolas-bioclimatiques')
            ->assertJsonPath('data.slug.en', 'bioclimatic-pergolas')
            ->assertJsonPath('data.slug.ar', 'bioclimatic-pergolas') // Arabic falls back to a latin slug
            ->assertJsonPath('data.translation_status.fr', true)
            ->assertJsonPath('data.translation_status.es', false)
            ->json('data.id');

        // Duplicate titles get a unique slug per locale
        $this->postJson('/api/v1/admin/services', [
            'title' => ['fr' => 'Pergolas bioclimatiques'], 'status' => 'draft',
        ])->assertCreated()->assertJsonPath('data.slug.fr', 'pergolas-bioclimatiques-2');

        $this->getJson('/api/v1/services/bioclimatic-pergolas?locale=en')->assertOk();

        $this->putJson("/api/v1/admin/services/$id", ['published_locales' => ['fr']])->assertOk();
        $this->getJson('/api/v1/services/bioclimatic-pergolas?locale=en')->assertNotFound(); // cache invalidated
        $this->getJson('/api/v1/services/pergolas-bioclimatiques?locale=fr')->assertOk();

        $this->getJson('/api/v1/admin/services?search=pergolas')->assertOk()->assertJsonCount(2, 'data');
        $this->getJson("/api/v1/admin/services/$id")->assertOk()->assertJsonPath('data.icon', 'sun');

        $this->deleteJson("/api/v1/admin/services/$id")->assertNoContent();
        $this->assertNull(Service::find($id));
    }

    public function test_faq_blog_and_collection_management(): void
    {
        $this->seed([SettingsSeeder::class, ContentSeeder::class]);
        $this->editor();

        $this->postJson('/api/v1/admin/faqs', [
            'context' => 'service',
            'question' => ['en' => 'Question?'], 'answer' => ['en' => 'Answer.'],
            'published_locales' => ['en'],
        ])->assertUnprocessable()->assertJsonValidationErrors('service_id');

        $faqId = $this->postJson('/api/v1/admin/faqs', [
            'context' => 'general',
            'question' => ['en' => 'Do you work outside Marrakech?'], 'answer' => ['en' => 'Yes, on request.'],
            'status' => 'published', 'published_locales' => ['en'],
        ])->assertCreated()->json('data.id');
        $this->getJson('/api/v1/faqs?context=general&locale=en')->assertOk()->assertJsonCount(7, 'data');

        $ids = Faq::where('context', 'general')->orderByDesc('id')->pluck('id')->all();
        $this->postJson('/api/v1/admin/reorder', ['type' => 'faqs', 'ids' => $ids])->assertOk();
        $this->assertSame($faqId, $this->getJson('/api/v1/faqs?context=general&locale=en')->json('data.0.id'));

        $this->postJson('/api/v1/admin/blog-posts', [
            'title' => ['fr' => 'Entretenir une terrasse en bois'],
            'body' => ['fr' => str_repeat('mot ', 600)],
            'status' => 'published', 'published_locales' => ['fr'],
        ])->assertCreated()->assertJsonPath('data.slug.fr', 'entretenir-une-terrasse-en-bois')
            ->assertJsonPath('data.reading_minutes', 3);
        $this->getJson('/api/v1/blog?locale=fr')->assertOk()->assertJsonPath('meta.total', 19);

        $this->getJson('/api/v1/admin/collections')->assertOk();
        $this->getJson('/api/v1/admin/blog-categories')->assertOk()->assertJsonPath('data.0.posts_count', 2);
        $this->postJson('/api/v1/admin/collections/stats', [
            'title' => ['en' => 'Founded'], 'data' => ['value' => '2025'],
        ])->assertCreated();
        $this->postJson('/api/v1/admin/collections/not_a_group', ['title' => ['en' => 'x']])->assertNotFound();
    }

    public function test_page_sections_can_be_edited_per_locale(): void
    {
        $this->seed([SettingsSeeder::class, ContentSeeder::class]);
        $this->editor();

        $sections = $this->getJson('/api/v1/admin/pages/home')->assertOk()->json('data');
        $hero = collect($sections)->firstWhere('key', 'hero');

        $this->putJson("/api/v1/admin/page-sections/{$hero['id']}", [
            'content' => ['en' => ['title' => 'Design your escape, in wood.']],
        ])->assertOk();

        $section = PageSection::find($hero['id']);
        $this->assertSame('Design your escape, in wood.', $section->content['en']['title']);
        $this->assertSame(['title' => 'Design your escape, in wood.'], $section->content['en']); // a sent language is replaced
        $this->assertSame('Dessinez votre refuge.', $section->content['fr']['title'] ?? null);     // other languages untouched

        $this->getJson('/api/v1/pages/home?locale=en')->assertJsonPath('data.sections.hero.content.title', 'Design your escape, in wood.');
    }

    public function test_settings_whitelist(): void
    {
        $this->seed(SettingsSeeder::class);
        $this->editor(); // editors cannot manage settings
        $this->getJson('/api/v1/admin/settings')->assertForbidden();

        $this->editor('admin');
        $settings = $this->getJson('/api/v1/admin/settings')->assertOk()->json('data');
        $this->assertSame('contact@aframedream.ma', $settings['contact.email']['value']);
        $this->assertTrue($settings['company.tagline']['is_translatable']);

        $this->putJson('/api/v1/admin/settings', ['settings' => ['app.key' => 'nope']])->assertUnprocessable();
        $this->putJson('/api/v1/admin/settings', ['settings' => ['contact.email' => 'not-an-email']])->assertUnprocessable();
        $this->putJson('/api/v1/admin/settings', ['settings' => [
            'social.youtube' => 'https://www.youtube.com/@aframedreamma',
            'company.tagline' => ['en' => 'Wooden spaces, built for living'],
        ]])->assertOk();

        $this->assertSame('https://www.youtube.com/@aframedreamma', Setting::get('social.youtube'));
        $this->getJson('/api/v1/site?locale=en')->assertJsonPath('data.social.youtube', 'https://www.youtube.com/@aframedreamma');
    }

    public function test_media_upload_stores_images_by_month_and_rejects_svg(): void
    {
        Storage::fake('public');
        $this->editor();

        $response = $this->postJson('/api/v1/admin/media', [
            'file' => UploadedFile::fake()->image('cabin.jpg', 1600, 900),
            'alt' => ['fr' => 'Cabane A-Frame', 'en' => 'A-frame cabin'],
        ])->assertCreated()
            ->assertJsonPath('data.width', 1600)
            ->assertJsonPath('data.height', 900)
            ->assertJsonPath('data.mime', 'image/jpeg');

        $path = $response->json('data.path');
        $this->assertStringStartsWith('media/'.now()->format('Y/m').'/', $path);
        Storage::disk('public')->assertExists($path);
        $this->assertStringStartsWith('http', $response->json('data.url'));

        $svg = UploadedFile::fake()->createWithContent('logo.svg', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
        $this->postJson('/api/v1/admin/media', ['file' => $svg])->assertUnprocessable();

        $this->postJson('/api/v1/admin/media', [
            'file' => UploadedFile::fake()->create('huge.jpg', 16 * 1024, 'image/jpeg'),
        ])->assertUnprocessable();

        $id = $response->json('data.id');
        $this->getJson('/api/v1/admin/media?type=image')->assertOk()->assertJsonCount(1, 'data');
        $this->deleteJson("/api/v1/admin/media/$id")->assertNoContent();
        Storage::disk('public')->assertMissing($path);
    }
}
