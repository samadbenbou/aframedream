<?php

namespace App\Services;

use App\Models\Client;
use App\Models\ClientProject;
use App\Models\Conversation;
use App\Models\GuideDownload;
use App\Models\Invoice;
use App\Models\Lead;
use App\Models\Payment;
use App\Models\Quotation;
use App\Models\Service;
use App\Models\Setting;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/** Dashboard KPIs and charts — computed exclusively from database records. */
class DashboardService
{
    public const OPEN_INVOICE = ['issued', 'partially_paid', 'overdue'];

    public function build(int $months, string $locale): array
    {
        $months = max(1, min(36, $months));
        $start = now()->startOfMonth()->subMonths($months - 1);
        $keys = [];
        for ($d = $start->copy(); $d <= now(); $d->addMonth()) {
            $keys[] = $d->format('Y-m');
        }

        return [
            'kpis' => $this->kpis(),
            'currency' => (string) Setting::get('documents.currency', 'MAD'),
            'period' => ['months' => $months, 'from' => $start->toDateString(), 'to' => now()->toDateString()],
            'charts' => [
                'leads_over_time' => $this->leadsOverTime($start, $keys),
                'lead_sources' => Lead::query()->where('created_at', '>=', $start)->select('source', DB::raw('COUNT(*) as total'))
                    ->groupBy('source')->orderByDesc('total')->get()->map(fn ($r) => ['source' => $r->source, 'total' => (int) $r->total])->all(),
                'quotations_monthly' => $this->quotationsMonthly($start, $keys),
                'invoice_revenue' => $this->invoiceRevenue($start, $keys),
                'service_demand' => $this->serviceDemand($start, $locale),
                'investment_inquiries' => $this->investmentInquiries($start, $keys),
            ],
            'recent_leads' => Lead::query()->with(['service', 'assignee'])->latest()->limit(6)->get(),
            'recent_conversations' => Conversation::query()->with(['latestMessage.user', 'assignee'])
                ->orderByDesc('last_message_at')->limit(5)->get(),
        ];
    }

    public function kpis(): array
    {
        $activeClientIds = ClientProject::query()->whereIn('status', ClientProject::ACTIVE_STATUSES)->pluck('client_id')
            ->merge(Quotation::query()->whereIn('status', ['sent', 'accepted'])->pluck('client_id'))
            ->merge(Invoice::query()->whereIn('status', self::OPEN_INVOICE)->pluck('client_id'))
            ->unique();

        return [
            'total_leads' => Lead::count(),
            'new_leads' => Lead::where('status', 'new')->count(),
            'new_leads_7d' => Lead::where('created_at', '>=', now()->subDays(7))->count(),
            'active_clients' => Client::query()->whereIn('id', $activeClientIds)->count(),
            'total_clients' => Client::count(),
            'investment_inquiries' => Lead::where('type', 'investor')->count(),
            'guide_requests' => Lead::where('source', 'investment_guide')->count(),
            'guide_downloads_30d' => GuideDownload::where('first_downloaded_at', '>=', now()->subDays(30))->count(),
            'guide_downloads_total' => (int) GuideDownload::sum('download_count'),
            'pending_quotations' => Quotation::whereIn('status', ['draft', 'sent'])->count(),
            'accepted_quotations' => Quotation::whereIn('status', ['accepted', 'converted'])->count(),
            'invoices_total' => Invoice::whereNotIn('status', ['draft', 'cancelled'])->count(),
            'paid_invoices' => Invoice::where('status', 'paid')->count(),
            'overdue_invoices' => Invoice::where('status', 'overdue')->count(),
            'outstanding_amount' => number_format((float) Invoice::whereIn('status', self::OPEN_INVOICE)
                ->sum(DB::raw('total - amount_paid')), 2, '.', ''),
            'revenue_paid_year' => number_format((float) Payment::query()->whereHas('invoice', fn ($q) => $q->where('status', '!=', 'cancelled'))
                ->whereYear('paid_at', now()->year)->sum('amount'), 2, '.', ''),
            'active_projects' => ClientProject::whereIn('status', ClientProject::ACTIVE_STATUSES)->count(),
            'unread_conversations' => Conversation::where('status', 'open')->where('unread_for_staff', '>', 0)->count(),
            'open_conversations' => Conversation::where('status', 'open')->count(),
        ];
    }

    private function fill(array $keys, array $rows, array $zero): array
    {
        return array_map(fn ($k) => ['month' => $k] + ($rows[$k] ?? $zero), $keys);
    }

    private function leadsOverTime(Carbon $start, array $keys): array
    {
        $rows = Lead::query()->where('created_at', '>=', $start)
            ->selectRaw("DATE_FORMAT(created_at, '%Y-%m') as m, COUNT(*) as total, SUM(type = 'investor') as investor, SUM(type = 'client') as client")
            ->groupBy('m')->get()
            ->mapWithKeys(fn ($r) => [$r->m => ['total' => (int) $r->total, 'investor' => (int) $r->investor, 'client' => (int) $r->client]])->all();

        return $this->fill($keys, $rows, ['total' => 0, 'investor' => 0, 'client' => 0]);
    }

    private function quotationsMonthly(Carbon $start, array $keys): array
    {
        $rows = Quotation::query()->where('issue_date', '>=', $start->toDateString())
            ->selectRaw("DATE_FORMAT(issue_date, '%Y-%m') as m, COUNT(*) as c, SUM(total) as amount, SUM(status IN ('accepted','converted')) as accepted")
            ->groupBy('m')->get()
            ->mapWithKeys(fn ($r) => [$r->m => ['count' => (int) $r->c, 'amount' => number_format((float) $r->amount, 2, '.', ''), 'accepted' => (int) $r->accepted]])->all();

        return $this->fill($keys, $rows, ['count' => 0, 'amount' => '0.00', 'accepted' => 0]);
    }

    private function invoiceRevenue(Carbon $start, array $keys): array
    {
        $invoiced = Invoice::query()->whereNotIn('status', ['draft', 'cancelled'])->where('issue_date', '>=', $start->toDateString())
            ->selectRaw("DATE_FORMAT(issue_date, '%Y-%m') as m, SUM(total) as amount")->groupBy('m')->pluck('amount', 'm');
        $paid = Payment::query()->where('paid_at', '>=', $start->toDateString())
            ->whereHas('invoice', fn ($q) => $q->where('status', '!=', 'cancelled'))
            ->selectRaw("DATE_FORMAT(paid_at, '%Y-%m') as m, SUM(amount) as amount")->groupBy('m')->pluck('amount', 'm');

        return array_map(fn ($k) => [
            'month' => $k,
            'invoiced' => number_format((float) ($invoiced[$k] ?? 0), 2, '.', ''),
            'paid' => number_format((float) ($paid[$k] ?? 0), 2, '.', ''),
        ], $keys);
    }

    private function serviceDemand(Carbon $start, string $locale): array
    {
        $rows = Lead::query()->where('created_at', '>=', $start)->whereNotNull('service_id')
            ->select('service_id', DB::raw('COUNT(*) as total'))->groupBy('service_id')->orderByDesc('total')->get();
        $services = Service::query()->whereIn('id', $rows->pluck('service_id'))->get()->keyBy('id');

        return $rows->map(fn ($r) => [
            'service_id' => (int) $r->service_id,
            'service' => $services[$r->service_id]?->tr('title', $locale, true) ?? '#'.$r->service_id,
            'total' => (int) $r->total,
        ])->values()->all();
    }

    private function investmentInquiries(Carbon $start, array $keys): array
    {
        $rows = Lead::query()->where('type', 'investor')->where('created_at', '>=', $start)
            ->selectRaw("DATE_FORMAT(created_at, '%Y-%m') as m, SUM(source = 'investment_guide') as guide, SUM(source <> 'investment_guide') as contact")
            ->groupBy('m')->get()
            ->mapWithKeys(fn ($r) => [$r->m => ['guide' => (int) $r->guide, 'contact' => (int) $r->contact]])->all();

        return $this->fill($keys, $rows, ['guide' => 0, 'contact' => 0]);
    }
}
