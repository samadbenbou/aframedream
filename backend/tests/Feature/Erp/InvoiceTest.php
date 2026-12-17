<?php

namespace Tests\Feature\Erp;

use App\Models\Invoice;
use Database\Factories\InvoiceFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class InvoiceTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    private function draftInvoice(array $overrides = []): array
    {
        return $this->postJson('/api/v1/admin/invoices', $this->documentPayload($this->client(), $overrides))->assertCreated()->json('data');
    }

    public function test_numbering_is_assigned_sequentially_on_issue(): void
    {
        $this->signIn('accountant');
        $a = $this->draftInvoice();
        $b = $this->draftInvoice();
        $this->assertNull($a['number']);
        $this->assertNotNull($a['due_date'], 'due date defaults from payment terms');

        $year = now()->year;
        $this->postJson("/api/v1/admin/invoices/{$b['id']}/issue")->assertOk()->assertJsonPath('data.number', "FAC-$year-0001")->assertJsonPath('data.status', 'issued');
        $this->postJson("/api/v1/admin/invoices/{$a['id']}/issue")->assertOk()->assertJsonPath('data.number', "FAC-$year-0002");
        $this->postJson("/api/v1/admin/invoices/{$a['id']}/issue")->assertStatus(422);
        $this->assertNotNull(Invoice::find($a['id'])->issued_at);
    }

    public function test_issued_invoices_are_locked(): void
    {
        $this->signIn('accountant');
        $inv = $this->draftInvoice();
        $this->putJson("/api/v1/admin/invoices/{$inv['id']}", $this->documentPayload(Invoice::find($inv['id'])->client, ['subject' => 'Changed']))->assertOk();
        $this->postJson("/api/v1/admin/invoices/{$inv['id']}/issue")->assertOk();
        $this->putJson("/api/v1/admin/invoices/{$inv['id']}", $this->documentPayload(Invoice::find($inv['id'])->client))->assertStatus(422);
        $this->deleteJson("/api/v1/admin/invoices/{$inv['id']}")->assertStatus(422);
        $this->postJson('/api/v1/admin/invoices', $this->documentPayload($this->client(), ['valid_until' => now()->toDateString()]))->assertStatus(422);
    }

    public function test_payments_drive_the_status(): void
    {
        $this->signIn('accountant');
        $inv = $this->draftInvoice(); // total 16 950.00
        $this->postJson("/api/v1/admin/invoices/{$inv['id']}/payments", ['amount' => 100, 'method' => 'cash', 'paid_at' => now()->toDateString()])->assertStatus(422);

        $this->postJson("/api/v1/admin/invoices/{$inv['id']}/issue")->assertOk();
        $p1 = $this->postJson("/api/v1/admin/invoices/{$inv['id']}/payments", ['amount' => 5000, 'method' => 'bank_transfer', 'paid_at' => now()->toDateString(), 'reference' => 'VIR-001'])
            ->assertCreated()->json('data');
        $this->assertSame('partially_paid', Invoice::find($inv['id'])->status);
        $this->assertSame('11950.00', Invoice::find($inv['id'])->balance_due);

        $this->postJson("/api/v1/admin/invoices/{$inv['id']}/payments", ['amount' => 20000, 'method' => 'cash', 'paid_at' => now()->toDateString()])
            ->assertStatus(422)->assertJsonValidationErrors('amount');

        $this->postJson("/api/v1/admin/invoices/{$inv['id']}/payments", ['amount' => 11950, 'method' => 'cheque', 'paid_at' => now()->toDateString()])->assertCreated();
        $paid = Invoice::find($inv['id']);
        $this->assertSame('paid', $paid->status);
        $this->assertNotNull($paid->paid_at);
        $this->assertSame('16950.00', $paid->amount_paid);

        $paymentId = collect($p1['payments'])->firstWhere('reference', 'VIR-001')['id'];
        $this->deleteJson("/api/v1/admin/payments/$paymentId")->assertOk()->assertJsonPath('data.status', 'partially_paid');
        $this->assertSame('partially_paid', Invoice::find($inv['id'])->status);

        $this->postJson("/api/v1/admin/invoices/{$inv['id']}/cancel")->assertStatus(422);
    }

    public function test_cancel_and_overdue_command(): void
    {
        $this->signIn('accountant');
        $inv = $this->draftInvoice();
        $this->postJson("/api/v1/admin/invoices/{$inv['id']}/issue")->assertOk();
        $this->postJson("/api/v1/admin/invoices/{$inv['id']}/cancel")->assertOk()->assertJsonPath('data.status', 'cancelled');
        $this->postJson("/api/v1/admin/invoices/{$inv['id']}/payments", ['amount' => 1, 'method' => 'cash', 'paid_at' => now()->toDateString()])->assertStatus(422);

        $late = InvoiceFactory::new()->create(['status' => 'issued', 'number' => 'FAC-2026-0900', 'issue_date' => now()->subDays(60), 'due_date' => now()->subDays(5)]);
        $dueToday = InvoiceFactory::new()->create(['status' => 'issued', 'number' => 'FAC-2026-0901', 'due_date' => now()->toDateString()]);
        $partial = InvoiceFactory::new()->create(['status' => 'partially_paid', 'number' => 'FAC-2026-0902', 'due_date' => now()->subDays(5)]);
        $this->artisan('invoices:mark-overdue')->assertSuccessful();
        $this->assertSame('overdue', $late->fresh()->status);
        $this->assertSame('issued', $dueToday->fresh()->status);
        $this->assertSame('partially_paid', $partial->fresh()->status);
    }

    public function test_invoice_pdf_fr_and_ar(): void
    {
        $this->signIn('accountant');
        foreach (['fr', 'ar'] as $l) {
            $inv = $this->draftInvoice(['locale' => $l]);
            $this->postJson("/api/v1/admin/invoices/{$inv['id']}/issue")->assertOk();
            $res = $this->get("/api/v1/admin/invoices/{$inv['id']}/pdf")->assertOk();
            $this->assertSame('application/pdf', $res->headers->get('Content-Type'));
            $this->assertStringStartsWith('%PDF', $res->getContent());
            $this->get("/api/v1/admin/invoices/{$inv['id']}/print")->assertOk()->assertSee('window.print()', false);
        }
    }
}
