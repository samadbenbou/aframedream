<?php

namespace Tests\Feature\Guide;

use App\Http\Controllers\Api\Admin\InvestmentGuideController;
use App\Models\InvestmentGuide;
use App\Models\User;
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
