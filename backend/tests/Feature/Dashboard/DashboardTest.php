<?php

namespace Tests\Feature\Dashboard;

use App\Models\Conversation;
use App\Models\GuideDownload;
use App\Models\Payment;
use Database\Factories\InvoiceFactory;
use Database\Factories\LeadFactory;
use Database\Factories\QuotationFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    public function test_empty_database_gives_zeroes_and_zero_filled_months(): void
    {
        $this->signIn('editor');
        $data = $this->getJson('/api/v1/admin/dashboard?months=6')->assertOk()->json('data');
        $this->assertSame(0, $data['kpis']['total_leads']);
        $this->assertSame(0, $data['kpis']['guide_downloads_total']);
        $this->assertCount(6, $data['charts']['leads_over_time']);
        $this->assertSame([0], array_values(array_unique(array_column($data['charts']['leads_over_time'], 'total'))));
        $this->assertSame([], $data['recent_leads']); // editor has no crm.view
    }

    public function test_numbers_come_from_real_records(): void
    {
        $this->signIn('admin');
        LeadFactory::new()->count(2)->create();
        LeadFactory::new()->investor()->create();
        LeadFactory::new()->create(['created_at' => now()->subMonths(2)->startOfMonth()->addDays(3)]);
        $investor = LeadFactory::new()->investor()->create();
        GuideDownload::create(['lead_id' => $investor->id, 'token_hash' => hash('sha256', Str::random(48)), 'locale' => 'fr', 'expires_at' => now()->addDay(), 'download_count' => 3]);

        $client = $this->client();
        QuotationFactory::new()->forClient($client)->create(['status' => 'sent']);
        QuotationFactory::new()->forClient($client)->create(['status' => 'accepted']);
        $paid = InvoiceFactory::new()->create(['status' => 'paid', 'number' => 'FAC-2026-0001', 'total' => 1200, 'amount_paid' => 1200, 'paid_at' => now()]);
        Payment::create(['invoice_id' => $paid->id, 'amount' => 1200, 'method' => 'bank_transfer', 'paid_at' => now()->toDateString()]);
        InvoiceFactory::new()->create(['status' => 'overdue', 'number' => 'FAC-2026-0002', 'total' => 500, 'amount_paid' => 100, 'due_date' => now()->subDays(3)]);
        Conversation::create(['public_token' => Str::random(48), 'status' => 'open', 'unread_for_staff' => 2, 'last_message_at' => now()]);

        $data = $this->getJson('/api/v1/admin/dashboard?months=12')->assertOk()->json('data');
        $k = $data['kpis'];
        $this->assertSame(5, $k['total_leads']);
        $this->assertSame(2, $k['investment_inquiries']);
        $this->assertSame(3, $k['guide_downloads_total']);
        $this->assertSame(1, $k['pending_quotations']);
        $this->assertSame(1, $k['accepted_quotations']);
        $this->assertSame(1, $k['paid_invoices']);
        $this->assertSame(1, $k['overdue_invoices']);
        $this->assertEquals(400, $k['outstanding_amount']);
        $this->assertEquals(1200, $k['revenue_paid_year']);
        $this->assertSame(1, $k['open_conversations']);

        $series = collect($data['charts']['leads_over_time']);
        $this->assertCount(12, $series);
        $this->assertSame(5, $series->sum('total'));
        $this->assertSame(4, $series->last()['total']);
        $this->assertNotEmpty($data['recent_leads']);
    }

    public function test_months_parameter_is_bounded(): void
    {
        $this->signIn('admin');
        $this->assertCount(36, $this->getJson('/api/v1/admin/dashboard?months=500')->json('data.charts.leads_over_time'));
        $this->assertCount(1, $this->getJson('/api/v1/admin/dashboard?months=0')->json('data.charts.leads_over_time'));
    }
}
