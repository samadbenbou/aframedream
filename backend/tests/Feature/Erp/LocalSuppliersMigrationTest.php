<?php

namespace Tests\Feature\Erp;

use App\Models\Supplier;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class LocalSuppliersMigrationTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    public function test_an_existing_site_gets_the_suppliers_once_and_keeps_its_own(): void
    {
        $migration = require database_path('migrations/2026_12_26_000900_add_local_suppliers.php');
        $rows = require database_path('data/local_suppliers.php');
        $this->assertSame(0, Supplier::query()->count()); // a new installation starts empty

        $this->signIn('manager');
        Supplier::query()->create(['name' => 'Menara Bois', 'category' => 'wood', 'phone' => '+212 600 00 00 00']);
        $migration->up();
        $migration->up();

        $this->assertSame(count($rows), Supplier::query()->count());
        $this->assertSame('+212 600 00 00 00', Supplier::query()->where('name', 'Menara Bois')->value('phone'));
        foreach (['solar', 'pool', 'wood', 'plants'] as $category) {
            $this->getJson("/api/v1/admin/suppliers?category={$category}")->assertOk()
                ->assertJsonPath('meta.total', collect($rows)->where(0, $category)->count());
        }
        // Every imported row can be opened and saved unchanged from the dashboard form
        foreach (Supplier::query()->get() as $supplier) {
            $data = $this->getJson("/api/v1/admin/suppliers/{$supplier->id}")->assertOk()->json('data');
            $this->putJson("/api/v1/admin/suppliers/{$supplier->id}", $data)->assertOk()
                ->assertJsonPath('data.phone', $data['phone'])->assertJsonPath('data.email', $data['email'])->assertJsonPath('data.notes', $data['notes']);
        }
    }

    public function test_transporters_and_craftsmen_are_added_once_with_known_categories(): void
    {
        $migration = require database_path('migrations/2026_12_26_001100_add_transport_and_craftsmen.php');
        $rows = require database_path('data/transport_and_craftsmen.php');
        $this->signIn('manager');
        $migration->up();
        $migration->up();

        $this->assertSame(count($rows), Supplier::query()->count());
        foreach (Supplier::query()->get() as $supplier) {
            $data = $this->getJson("/api/v1/admin/suppliers/{$supplier->id}")->assertOk()->json('data');
            $this->putJson("/api/v1/admin/suppliers/{$supplier->id}", $data)->assertOk()
                ->assertJsonPath('data.phone', $data['phone'])->assertJsonPath('data.email', $data['email'])->assertJsonPath('data.notes', $data['notes']);
        }
    }
}
