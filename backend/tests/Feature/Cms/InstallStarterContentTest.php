<?php

namespace Tests\Feature\Cms;

use App\Console\Commands\InstallStarterContent;
use App\Models\Service;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Process;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class InstallStarterContentTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_fills_an_empty_site_once_and_never_restores_deleted_content(): void
    {
        Storage::fake('public');
        $this->artisan('app:install')->assertSuccessful();
        $this->assertSame(1, User::query()->where('role', 'admin')->count());
        $this->assertGreaterThan(0, Service::query()->count());

        Service::query()->delete();
        $this->artisan('app:install')->assertSuccessful();
        $this->assertSame(0, Service::query()->count());
    }

    public function test_with_migrate_it_does_nothing_on_a_site_that_is_up_to_date(): void
    {
        Storage::fake('public');
        Storage::fake('local');
        $this->artisan('app:install --migrate')->assertSuccessful();
        $this->assertDatabaseCount('investment_guides', 4);
        $this->artisan('app:install --migrate')->doesntExpectOutputToContain('Already installed')->assertSuccessful();
    }

    public function test_the_first_request_prepares_the_database(): void
    {
        $ready = storage_path('framework/database-ready');
        @unlink($ready);
        config(['site.prepare_on_request' => true]);
        Process::fake(['*' => Process::sequence()->push(Process::result(exitCode: InstallStarterContent::BUSY))->push(Process::result())]);
        try {
            $this->getJson('/api/v1/faqs')->assertStatus(503)->assertHeader('Retry-After', '30');
            $this->getJson('/api/v1/faqs')->assertOk();
            $this->getJson('/api/v1/faqs')->assertOk();
            Process::assertRanTimes(fn () => true, 2);
        } finally {
            @unlink($ready);
        }
    }
}
