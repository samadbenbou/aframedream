<?php

namespace Tests\Feature\Erp;

use App\Models\ClientProject;
use App\Models\SupplierInvoice;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class SupplierTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    private function supplier(array $overrides = []): array
    {
        return $this->postJson('/api/v1/admin/suppliers', $overrides + [
            'name' => 'Atlas Bois', 'category' => 'wood', 'country' => 'ma', 'bank_rib' => '007 450 0001', 'payment_terms_days' => 15,
        ])->assertCreated()->json('data');
    }

    private function payload(int $supplierId, array $overrides = []): array
    {
        return $overrides + [
            'supplier_id' => $supplierId, 'supplier_number' => 'F-101', 'currency' => 'MAD', 'issue_date' => now()->toDateString(),
            'subtotal' => 10000, 'tax_total' => 2000,
        ];
    }

    private function invoice(int $supplierId, array $overrides = []): array
    {
        return $this->postJson('/api/v1/admin/supplier-invoices', $this->payload($supplierId, $overrides))->assertCreated()->json('data');
    }

    public function test_supplier_crud_and_reference(): void
    {
        $this->signIn('accountant');
        $s = $this->supplier();
        $this->assertSame('FRN-'.now()->year.'-00001', $s['reference']);
        $this->assertSame('MA', $s['country']);
        $this->assertTrue($s['is_active']);
        $this->putJson("/api/v1/admin/suppliers/{$s['id']}", ['is_active' => false])->assertOk()->assertJsonPath('data.is_active', false);
        $this->getJson('/api/v1/admin/suppliers?search=atlas&category=wood')->assertOk()->assertJsonCount(1, 'data');
        $this->getJson('/api/v1/admin/suppliers?active=1')->assertOk()->assertJsonCount(0, 'data');
        $this->deleteJson("/api/v1/admin/suppliers/{$s['id']}")->assertNoContent();
    }

    public function test_sales_can_read_suppliers_without_bank_details(): void
    {
        $this->signIn('accountant');
        $s = $this->supplier();
        $this->getJson("/api/v1/admin/suppliers/{$s['id']}")->assertJsonPath('data.bank_rib', '007 450 0001');

        $this->signIn('sales');
        $this->getJson("/api/v1/admin/suppliers/{$s['id']}")->assertOk()->assertJsonMissingPath('data.bank_rib');
        $this->postJson('/api/v1/admin/suppliers', ['name' => 'X'])->assertForbidden();
        $this->postJson('/api/v1/admin/supplier-invoices', $this->payload($s['id']))->assertForbidden();
    }

    public function test_invoice_totals_and_default_due_date(): void
    {
        $this->signIn('accountant');
        $s = $this->supplier();
        $inv = $this->invoice($s['id'], ['total' => 1]);
        $this->assertSame('12000.00', $inv['total'], 'total is computed by the server');
        $this->assertSame(now()->addDays(15)->toDateString(), $inv['due_date']);
        $this->assertSame('unpaid', $inv['status']);
        $this->deleteJson("/api/v1/admin/suppliers/{$s['id']}")->assertStatus(422);
    }

    public function test_same_supplier_invoice_cannot_be_entered_twice(): void
    {
        $this->signIn('accountant');
        $a = $this->supplier();
        $b = $this->supplier(['name' => 'Other']);
        $inv = $this->invoice($a['id']);
        $this->postJson('/api/v1/admin/supplier-invoices', $this->payload($a['id']))->assertStatus(422)->assertJsonValidationErrors('supplier_number');
        $this->invoice($b['id']);
        $this->putJson("/api/v1/admin/supplier-invoices/{$inv['id']}", $this->payload($a['id'], ['subject' => 'Same number, same record']))->assertOk();
        $this->postJson("/api/v1/admin/supplier-invoices/{$inv['id']}/cancel")->assertOk()->assertJsonPath('data.status', 'cancelled');
        $this->invoice($a['id']);
    }

    public function test_payments_drive_the_status(): void
    {
        $this->signIn('accountant');
        $s = $this->supplier();
        $inv = $this->invoice($s['id']);
        $url = "/api/v1/admin/supplier-invoices/{$inv['id']}";
        $pay = fn (float $amount) => $this->postJson("$url/payments", ['amount' => $amount, 'method' => 'cheque', 'paid_at' => now()->toDateString()]);

        $pay(5000)->assertCreated()->assertJsonPath('data.status', 'partially_paid')->assertJsonPath('data.balance_due', '7000.00');
        $pay(7000.5)->assertStatus(422)->assertJsonValidationErrors('amount');
        $this->putJson($url, $this->payload($s['id'], ['subtotal' => 1000, 'tax_total' => 0]))->assertStatus(422)->assertJsonValidationErrors('subtotal');
        $this->postJson("$url/cancel")->assertStatus(422);
        $res = $pay(7000)->assertCreated()->assertJsonPath('data.status', 'paid');
        $this->deleteJson('/api/v1/admin/supplier-payments/'.$res->json('data.payments.0.id'))->assertOk()->assertJsonPath('data.status', 'partially_paid');
    }

    public function test_overdue_filter_and_totals_per_currency(): void
    {
        $this->signIn('accountant');
        $s = $this->supplier();
        $this->invoice($s['id'], ['issue_date' => now()->subDays(40)->toDateString(), 'due_date' => now()->subDay()->toDateString()]);
        $this->invoice($s['id'], ['supplier_number' => 'F-102', 'due_date' => now()->toDateString()]);
        $this->invoice($s['id'], ['supplier_number' => 'F-103', 'currency' => 'EUR', 'subtotal' => 100, 'tax_total' => 0]);

        $this->getJson('/api/v1/admin/supplier-invoices?status=overdue')->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.status', 'overdue');
        $this->getJson('/api/v1/admin/supplier-invoices')->assertOk()->assertJsonCount(3, 'data')->assertJsonPath('totals', [
            ['currency' => 'MAD', 'invoiced' => '24000.00', 'paid' => '0.00', 'balance' => '24000.00', 'overdue' => '12000.00'],
            ['currency' => 'EUR', 'invoiced' => '100.00', 'paid' => '0.00', 'balance' => '100.00', 'overdue' => '0.00'],
        ]);
        $this->getJson("/api/v1/admin/suppliers/{$s['id']}")->assertOk()->assertJsonCount(3, 'data.invoices')->assertJsonPath('totals.0.overdue', '12000.00');
    }

    public function test_attachment_is_private_and_replaced(): void
    {
        Storage::fake('local');
        $this->signIn('accountant');
        $inv = $this->invoice($this->supplier()['id']);
        $url = "/api/v1/admin/supplier-invoices/{$inv['id']}/attachment";
        $this->get($url)->assertNotFound();
        $this->post($url, ['file' => UploadedFile::fake()->create('evil.html', 5, 'text/html')], ['Accept' => 'application/json'])->assertStatus(422);
        $this->post($url, ['file' => UploadedFile::fake()->image('scan.jpg')], ['Accept' => 'application/json'])->assertOk()->assertJsonPath('data.attachment_name', 'scan.jpg');
        $first = SupplierInvoice::find($inv['id'])->attachment_path;
        $this->post($url, ['file' => UploadedFile::fake()->image('scan2.jpg')], ['Accept' => 'application/json'])->assertOk();
        Storage::disk('local')->assertMissing($first);
        $this->get($url)->assertOk()->assertDownload('scan2.jpg');
        $this->signIn('editor');
        $this->getJson($url)->assertForbidden();
    }

    public function test_invoice_can_be_charged_to_a_client_project(): void
    {
        $this->signIn('accountant');
        $project = ClientProject::create(['client_id' => $this->client()->id, 'name' => 'Cabane Ourika']);
        $this->invoice($this->supplier()['id'], ['client_project_id' => $project->id]);
        $this->getJson("/api/v1/admin/supplier-invoices?client_project_id={$project->id}")->assertJsonPath('data.0.client_project.name', 'Cabane Ourika');
    }
}
