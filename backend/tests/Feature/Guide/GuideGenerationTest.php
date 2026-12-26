<?php

namespace Tests\Feature\Guide;

use App\Http\Controllers\Api\Admin\InvestmentGuideController;
use App\Models\Faq;
use App\Models\InvestmentGuide;
use App\Models\User;
use App\Services\Pdf\InvestmentGuideBuilder;
use App\Support\InvestorRegion;
use App\Support\Locales;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class GuideGenerationTest extends TestCase
{
    use RefreshDatabase;

    public function test_generates_fr_and_ar_brochures_and_registers_them(): void
    {
        Storage::fake('local');

        $this->artisan('guides:generate', ['--locale' => ['fr', 'ar'], '--guide-version' => '2026.12'])->assertSuccessful();

        foreach (['fr', 'ar'] as $l) {
            $guide = InvestmentGuide::where('locale', $l)->where('is_active', true)->firstOrFail();
            $this->assertSame('2026.12', $guide->version);
            Storage::disk('local')->assertExists($guide->file_path);
            $this->assertStringStartsWith('%PDF', Storage::disk('local')->get($guide->file_path));
            $this->assertGreaterThan(10_000, $guide->size);
        }

        // --if-missing skips locales that already have an active guide; re-running replaces in place
        $this->artisan('guides:generate', ['--locale' => ['fr'], '--if-missing' => true])->expectsOutputToContain('skipped')->assertSuccessful();
        $first = InvestmentGuide::where('locale', 'fr')->firstOrFail();
        $this->artisan('guides:generate', ['--locale' => ['fr'], '--guide-version' => '2027.01'])->assertSuccessful();
        $this->assertSame(1, InvestmentGuide::where('locale', 'fr')->count());
        $this->assertSame('2027.01', InvestmentGuide::where('locale', 'fr')->first()->version);
        Storage::disk('local')->assertMissing($first->file_path);
    }

    public function test_the_country_of_the_investor_decides_which_guide_is_downloaded(): void
    {
        Storage::fake('local');
        $faq = fn (string $context, string $question) => Faq::create([
            'context' => $context, 'question' => ['en' => $question], 'answer' => ['en' => 'Answer.'], 'status' => 'published', 'published_locales' => ['en'],
        ]);
        $faq('investment', 'For everyone?');
        $faq('investment_gulf', 'From the Gulf?');
        $faq('investment_europe', 'From Europe?');
        $builder = app(InvestmentGuideBuilder::class);
        $this->assertSame(['From the Gulf?'], array_column($builder->content('en', 'gulf')['regional'], 'q'));
        $this->assertSame([], $builder->content('en')['regional']);

        $guide = $builder->generate('en', '2026.12');
        $download = function (string $country) {
            $url = $this->postJson('/api/v1/investment-guide/request', [
                'full_name' => 'Test', 'email' => strtolower($country).'@example.com', 'phone' => '+212600000000', 'country' => $country, 'locale' => 'en', 'consent' => true, 'privacy_version' => '1',
            ])->assertCreated()->json('data.download_url');

            return $this->get($url)->assertOk()->headers->get('Content-Disposition');
        };
        $this->assertStringContainsString('EN_Gulf_', $download('SA'));
        $this->assertStringContainsString('EN_Europe_', $download('DE'));
        $this->assertStringContainsString('Guide_EN_v', $download('JP'));

        $regional = str_replace('.pdf', '-gulf.pdf', $guide->file_path);
        Storage::disk('local')->assertExists($regional);
        $builder->generate('en', '2027.01');
        Storage::disk('local')->assertMissing($regional);

        // A PDF uploaded by the team is the same for everyone
        $guide->fresh()->update(['original_name' => 'our-guide.pdf']);
        $this->assertStringContainsString('Guide_EN_v', $download('AE'));
    }

    public function test_every_region_has_its_questions_in_every_language(): void
    {
        $sets = require database_path('seeders/content/regional_faqs.php');
        $this->assertSame(array_map(InvestorRegion::faqContext(...), InvestorRegion::ALL), array_keys($sets));
        foreach ($sets as $context => $faqs) {
            $this->assertContains($context, Faq::CONTEXTS);
            $this->assertCount(6, $faqs);
            foreach ($faqs as $faq) {
                foreach (Locales::ALL as $l) {
                    $this->assertNotEmpty($faq['question'][$l]);
                    $this->assertNotEmpty($faq['answer'][$l]);
                }
            }
        }
    }

    /** Admin action (route to be registered by the coordinator: POST /admin/investment-guides/generate). */
    public function test_admin_can_regenerate_guides_from_cms_content(): void
    {
        Storage::fake('local');
        Route::middleware(['api', 'auth:sanctum', 'active', 'ability:guides.manage'])
            ->post('api/v1/admin/investment-guides/generate', [InvestmentGuideController::class, 'generate']);

        $this->actingAs(User::factory()->role('accountant')->create());
        $this->postJson('/api/v1/admin/investment-guides/generate', ['locales' => ['es']])->assertForbidden();

        $this->actingAs(User::factory()->role('editor')->create());
        $this->postJson('/api/v1/admin/investment-guides/generate', ['locales' => ['xx']])->assertStatus(422);
        $this->postJson('/api/v1/admin/investment-guides/generate', ['locales' => ['es'], 'version' => '2027.02'])
            ->assertOk()->assertJsonPath('data.0.locale', 'es')->assertJsonPath('data.0.version', '2027.02')
            ->assertJsonPath('data.0.is_active', true)->assertJsonMissingPath('data.0.file_path');
    }
}
