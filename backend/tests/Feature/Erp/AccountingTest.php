<?php

namespace Tests\Feature\Erp;

use App\Models\Expense;
use App\Models\Invoice;
use App\Models\Supplier;
use App\Models\SupplierInvoice;
use App\Models\TeamMember;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class AccountingTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    private const ADMIN = '/api/v1/admin';

    public function test_a_receipt_is_sent_accepted_and_paid_back(): void
    {
        Storage::fake('local');
        $accountant = $this->staff('accountant', ['locale' => 'en']);
        $person = $this->staff('editor', ['locale' => 'en']);
        $member = TeamMember::create(['full_name' => 'Youssef Amrani', 'user_id' => $person->id]);
        $today = now(config('site.timezone'))->toDateString();
        $url = self::ADMIN.'/my-space/expenses';

        $this->actingAs($person);
        $body = ['spent_on' => $today, 'category' => 'fuel', 'label' => 'Diesel', 'total' => 240, 'method' => 'cash'];
        $this->postJson($url, $body)->assertUnprocessable()->assertJsonValidationErrors('file');
        $id = $this->postJson($url, $body + ['file' => UploadedFile::fake()->image('ticket.jpg'), 'status' => 'reimbursed', 'team_member_id' => 999])
            ->assertCreated()->assertJsonPath('data.status', 'pending')->assertJsonPath('data.member.id', $member->id)->json('data.id');
        $this->get("$url/$id/receipt")->assertOk();
        $this->getJson(self::ADMIN."/expenses/$id")->assertForbidden();
        $this->assertSame('Youssef Amrani asks for a refund', $accountant->notifications()->first()->data['title']);

        $this->actingAs($accountant);
        $exp = self::ADMIN."/expenses/$id";
        $summary = self::ADMIN."/accounting?from=$today&to=$today";
        $this->getJson($summary)->assertOk()->assertJsonPath('data.expenses', '0.00'); // not accepted yet
        $this->postJson("$exp/reimburse", ['paid_at' => $today, 'method' => 'bank_transfer'])->assertConflict();
        $this->postJson("$exp/decide", ['status' => 'approved', 'tax_total' => 40])->assertOk();
        $this->postJson("$exp/decide", ['status' => 'refused'])->assertConflict();
        $this->getJson($summary)->assertJsonPath('data.expenses', '200.00')->assertJsonPath('data.to_reimburse', '240.00')->assertJsonPath('data.cash_out', '0.00');
        $this->postJson("$exp/reimburse", ['paid_at' => $today, 'method' => 'bank_transfer'])->assertOk()->assertJsonPath('data.status', 'reimbursed');
        $this->getJson($summary)->assertJsonPath('data.to_reimburse', '0.00')->assertJsonPath('data.cash_out', '240.00');
        $this->deleteJson($exp)->assertConflict();

        $this->actingAs($person);
        $this->deleteJson("$url/$id")->assertConflict();
        $this->actingAs($this->staff('sales'));
        $this->get("$url/$id/receipt")->assertNotFound();
    }

    public function test_the_accounts_of_a_period(): void
    {
        $this->signIn('accountant', ['locale' => 'en']);
        $client = $this->client();
        $sale = Invoice::create(['number' => 'FAC-2026-0001', 'client_id' => $client->id, 'status' => 'issued', 'currency' => 'MAD', 'issue_date' => '2026-03-10', 'subtotal' => 11000, 'discount_total' => 1000, 'tax_total' => 2000, 'total' => 12000]);
        $sale->payments()->create(['amount' => 6000, 'method' => 'bank_transfer', 'paid_at' => '2026-04-02']);
        $sale->refreshPaymentStatus()->save();
        foreach ([['status' => 'draft', 'currency' => 'MAD'], ['status' => 'cancelled', 'currency' => 'MAD'], ['status' => 'issued', 'currency' => 'EUR']] as $other) {
            Invoice::create($other + ['client_id' => $client->id, 'issue_date' => '2026-03-11', 'subtotal' => 999, 'total' => 999]);
        }
        $supplier = Supplier::create(['name' => '=Bois', 'category' => 'wood']);
        $buy = SupplierInvoice::create(['supplier_id' => $supplier->id, 'supplier_number' => 'B1', 'currency' => 'MAD', 'status' => 'unpaid', 'issue_date' => '2026-03-12', 'subtotal' => 3000, 'tax_total' => 600, 'total' => 3600]);
        $buy->payments()->create(['amount' => 3600, 'method' => 'cheque', 'paid_at' => '2026-03-20']);
        $buy->refreshPaymentStatus()->save();
        $this->postJson(self::ADMIN.'/expenses', ['spent_on' => '2026-03-15', 'category' => 'rent', 'label' => 'Office', 'total' => 1200, 'tax_total' => 200, 'method' => 'cash'])->assertCreated()->assertJsonPath('data.status', 'approved');

        $q = '?from=2026-03-01&to=2026-04-30';
        $this->getJson(self::ADMIN."/accounting$q")->assertOk()
            ->assertJsonPath('data.income', '10000.00')->assertJsonPath('data.purchases', '3000.00')->assertJsonPath('data.expenses', '1000.00')->assertJsonPath('data.result', '6000.00')
            ->assertJsonPath('data.cash_in', '6000.00')->assertJsonPath('data.cash_out', '4800.00')
            ->assertJsonPath('data.vat.on_payments', ['collected' => '1000.00', 'deductible' => '800.00', 'balance' => '200.00'])
            ->assertJsonPath('data.vat.on_invoices', ['collected' => '2000.00', 'deductible' => '800.00', 'balance' => '1200.00'])
            ->assertJsonPath('data.receivable', '6000.00')->assertJsonPath('data.payable', '0.00')->assertJsonPath('data.other_currencies', 1)
            ->assertJsonPath('data.months.0', ['month' => '2026-03', 'income' => '10000.00', 'costs' => '4000.00', 'cash_in' => '0.00', 'cash_out' => '4800.00'])
            ->assertJsonPath('data.months.1.cash_in', '6000.00');

        $csv = $this->get(self::ADMIN."/accounting/export$q")->assertOk()->streamedContent();
        $rows = array_map(fn ($l) => str_getcsv($l, ';', '"', ''), array_filter(explode("\n", substr($csv, 3))));
        $this->assertSame(['Date', 'Journal', 'Document', 'Account', 'Label', 'Debit', 'Credit'], array_shift($rows));
        $n = fn (string $v) => (float) str_replace(',', '.', $v);
        $this->assertEqualsWithDelta(array_sum(array_map(fn ($r) => $n($r[5]), $rows)), array_sum(array_map(fn ($r) => $n($r[6]), $rows)), 0.001);
        $this->assertCount(13, $rows);
        $this->assertContains(['10/03/2026', 'VTE', 'FAC-2026-0001', '7124', trim($client->display_name), '', '10000,00'], $rows);
        $this->assertStringContainsString("'=Bois B1", $csv);
        $this->getJson(self::ADMIN.'/accounting?from=2026-04-30&to=2026-03-01')->assertUnprocessable();
        $this->assertSame(1, Expense::count());
    }
}
