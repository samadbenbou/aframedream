<?php

namespace Tests\Feature\Erp;

use App\Mail\DocumentMail;
use App\Models\Invoice;
use App\Models\Quotation;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class QuotationTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    public function test_totals_are_computed_server_side(): void
    {
        $this->signIn('sales');
        $client = $this->client();

        $payload = $this->documentPayload($client);
        $payload['items'][0]['line_total'] = 1; // ignored
        $payload['total'] = 999999;             // ignored

        $res = $this->postJson('/api/v1/admin/quotations', $payload)->assertCreated();
        $res->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.subtotal', '15000.00')
            ->assertJsonPath('data.discount_total', '500.00')
            ->assertJsonPath('data.tax_total', '2450.00')
            ->assertJsonPath('data.total', '16950.00')
            ->assertJsonPath('data.items.1.line_total', '4500.00')
            ->assertJsonCount(2, 'data.tax_breakdown');
        $this->assertMatchesRegularExpression('/^DEV-\d{4}-\d{4}$/', $res->json('data.number'));
        $this->assertNotNull($res->json('data.valid_until'), 'validity defaults from settings');
    }

    public function test_update_replaces_items_and_locks_non_editable_statuses(): void
    {
        $this->signIn('sales');
        $client = $this->client();
        $id = $this->postJson('/api/v1/admin/quotations', $this->documentPayload($client))->json('data.id');

        $payload = $this->documentPayload($client, ['items' => [['description' => 'Forfait unique', 'quantity' => 2, 'unit' => 'lot', 'unit_price' => 100, 'tax_rate' => 0]]]);
        $this->putJson("/api/v1/admin/quotations/$id", $payload)->assertOk()
            ->assertJsonCount(1, 'data.items')->assertJsonPath('data.total', '200.00');

        $this->postJson("/api/v1/admin/quotations/$id/status", ['status' => 'accepted'])->assertOk()->assertJsonPath('data.status', 'accepted');
        $this->assertNotNull(Quotation::find($id)->accepted_at);
        $this->putJson("/api/v1/admin/quotations/$id", $payload)->assertStatus(422);
    }

    public function test_validation_of_items_and_dates(): void
    {
        $this->signIn('sales');
        $client = $this->client();
        $this->postJson('/api/v1/admin/quotations', $this->documentPayload($client, ['items' => []]))->assertStatus(422)->assertJsonValidationErrors('items');
        $this->postJson('/api/v1/admin/quotations', $this->documentPayload($client, ['items' => [['description' => 'x', 'quantity' => 0, 'unit' => 'pcs', 'unit_price' => -1, 'tax_rate' => 20]]]))
            ->assertStatus(422)->assertJsonValidationErrors(['items.0.quantity', 'items.0.unit', 'items.0.unit_price']);
        $this->postJson('/api/v1/admin/quotations', $this->documentPayload($client, ['due_date' => now()->toDateString()]))->assertStatus(422)->assertJsonValidationErrors('due_date');
        $this->postJson('/api/v1/admin/quotations', $this->documentPayload($client, ['currency' => 'GBP']))->assertStatus(422);
    }

    public function test_duplicate_and_convert_to_invoice(): void
    {
        $this->signIn('manager');
        $client = $this->client();
        $q = $this->postJson('/api/v1/admin/quotations', $this->documentPayload($client))->json('data');

        $copy = $this->postJson("/api/v1/admin/quotations/{$q['id']}/duplicate")->assertCreated()->json('data');
        $this->assertNotSame($q['number'], $copy['number']);
        $this->assertSame('draft', $copy['status']);
        $this->assertSame($q['total'], $copy['total']);

        $inv = $this->postJson("/api/v1/admin/quotations/{$q['id']}/convert")->assertCreated()->json('data');
        $this->assertSame('draft', $inv['status']);
        $this->assertNull($inv['number'], 'drafts are not numbered');
        $this->assertSame('16950.00', $inv['total']);
        $this->assertCount(2, $inv['items']);
        $this->assertSame('converted', Quotation::find($q['id'])->status);
        $this->assertSame($q['id'], Invoice::find($inv['id'])->quotation_id);

        $this->postJson("/api/v1/admin/quotations/{$q['id']}/convert")->assertStatus(422);
        $this->deleteJson("/api/v1/admin/quotations/{$q['id']}")->assertStatus(422);
    }

    public function test_pdf_and_print_in_french_and_arabic(): void
    {
        $this->signIn('accountant');
        $client = $this->client(['name' => 'محمد العلوي']);
        $id = $this->postJson('/api/v1/admin/quotations', $this->documentPayload($client))->json('data.id');

        $fr = $this->get("/api/v1/admin/quotations/$id/pdf")->assertOk();
        $this->assertSame('application/pdf', $fr->headers->get('Content-Type'));
        $this->assertStringStartsWith('%PDF', $fr->getContent());
        $this->assertStringContainsString('inline', $fr->headers->get('Content-Disposition'));

        $this->get("/api/v1/admin/quotations/$id/pdf?download=1")->assertOk()->assertHeader('Content-Type', 'application/pdf')
            ->assertDownload();

        $id2 = $this->postJson('/api/v1/admin/quotations', $this->documentPayload($client, ['locale' => 'ar']))->json('data.id');
        $ar = $this->get("/api/v1/admin/quotations/$id2/pdf")->assertOk();
        $this->assertSame('application/pdf', $ar->headers->get('Content-Type'));
        $this->assertStringStartsWith('%PDF', $ar->getContent());

        $print = $this->get("/api/v1/admin/quotations/$id2/print")->assertOk();
        $this->assertStringContainsString('text/html', $print->headers->get('Content-Type'));
        $this->assertStringContainsString('dir="rtl"', $print->getContent());
        $this->assertStringContainsString('window.print()', $print->getContent());
        $this->assertStringContainsString('size: A4', $print->getContent());
    }

    public function test_send_by_email_queues_the_pdf(): void
    {
        Mail::fake();
        $this->signIn('sales');
        $client = $this->client(['email' => 'client@example.com']);
        $id = $this->postJson('/api/v1/admin/quotations', $this->documentPayload($client))->json('data.id');

        $this->postJson("/api/v1/admin/quotations/$id/send", ['message' => 'Voici notre proposition.'])->assertOk()->assertJsonPath('data.status', 'sent');
        Mail::assertQueued(DocumentMail::class, fn (DocumentMail $m) => $m->hasTo('client@example.com'));
        $this->assertNotNull(Quotation::find($id)->sent_at);

        $noMail = $this->client(['email' => null]);
        $id2 = $this->postJson('/api/v1/admin/quotations', $this->documentPayload($noMail))->json('data.id');
        $this->postJson("/api/v1/admin/quotations/$id2/send")->assertStatus(422);
    }
}
