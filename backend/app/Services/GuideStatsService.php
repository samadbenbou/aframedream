<?php

namespace App\Services;

use App\Models\GuideDownload;
use App\Models\Lead;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/** Investment-guide funnel statistics (all values counted from stored leads and download links). */
class GuideStatsService
{
    public function build(Request $request, string $locale): array
    {
        $leads = $this->leadQuery($request);
        $leadIds = (clone $leads)->pluck('id');
        $links = GuideDownload::query()->whereIn('lead_id', $leadIds);

        $leadCount = $leadIds->count();
        // Each form submission counts as a request: first submission + repeats merged into the same lead.
        $requests = $leadCount + (int) (clone $leads)->sum(DB::raw("COALESCE(JSON_UNQUOTE(JSON_EXTRACT(meta, '$.repeat_submissions')), 0)"));
        $uniqueDownloaders = (clone $links)->where('download_count', '>', 0)->distinct()->count('lead_id');
        $converted = (clone $leads)->whereNotNull('client_id')->count();
        $from = $request->query('date_from') ? Carbon::parse($request->query('date_from'))->startOfMonth() : now()->startOfMonth()->subMonths(11);
        $to = $request->query('date_to') ? Carbon::parse($request->query('date_to'))->endOfMonth() : now()->endOfMonth();

        $byMonthReq = (clone $links)->whereBetween('created_at', [$from, $to])
            ->selectRaw("DATE_FORMAT(created_at, '%Y-%m') as m, COUNT(*) as c")->groupBy('m')->pluck('c', 'm');
        $byMonthDl = (clone $links)->whereNotNull('first_downloaded_at')->whereBetween('first_downloaded_at', [$from, $to])
            ->selectRaw("DATE_FORMAT(first_downloaded_at, '%Y-%m') as m, COUNT(*) as c")->groupBy('m')->pluck('c', 'm');
        $months = [];
        for ($d = $from->copy()->startOfMonth(); $d <= $to; $d->addMonth()) {
            $k = $d->format('Y-m');
            $months[] = ['month' => $k, 'requests' => (int) ($byMonthReq[$k] ?? 0), 'downloads' => (int) ($byMonthDl[$k] ?? 0)];
            if (count($months) > 36) {
                break;
            }
        }

        return [
            'totals' => [
                'leads' => $leadCount,
                'requests' => $requests,
                'links_issued' => (clone $links)->count(),
                'downloads' => (int) (clone $links)->sum('download_count'),
                'unique_downloaders' => $uniqueDownloaders,
                'emailed' => (clone $links)->where('emailed', true)->count(),
                'download_rate' => $leadCount ? round($uniqueDownloaders / $leadCount * 100, 1) : 0.0, // % of guide leads who downloaded
                'conversion_rate' => $leadCount ? round($converted / $leadCount * 100, 1) : 0.0,       // % of guide leads converted to clients
            ],
            'converted_to_client' => $converted,
            'by_month' => $months,
            'by_country' => (clone $leads)->select('country', DB::raw('COUNT(*) as total'))->groupBy('country')->orderByDesc('total')->get()
                ->map(fn ($r) => ['country' => $r->country, 'name' => Countries::name($r->country, $locale), 'total' => (int) $r->total])->all(),
            'by_locale' => (clone $leads)->select('locale', DB::raw('COUNT(*) as total'))->groupBy('locale')->orderByDesc('total')->get()
                ->map(fn ($r) => ['locale' => $r->locale, 'total' => (int) $r->total])->all(),
            'by_budget' => (clone $leads)->select('budget_range', DB::raw('COUNT(*) as total'))->groupBy('budget_range')->orderByDesc('total')->get()
                ->map(fn ($r) => ['budget_range' => $r->budget_range, 'label' => OptionLabels::label($r->budget_range, $locale, ['budget_options']), 'total' => (int) $r->total])->all(),
        ];
    }

    private function leadQuery(Request $request): Builder
    {
        $q = Lead::query()->where('source', 'investment_guide');
        if ($from = $request->query('date_from')) {
            $q->where('created_at', '>=', Carbon::parse($from)->startOfDay());
        }
        if ($to = $request->query('date_to')) {
            $q->where('created_at', '<=', Carbon::parse($to)->endOfDay());
        }
        foreach (['country' => 'country', 'locale' => 'locale', 'budget_range' => 'budget_range'] as $param => $col) {
            if ($v = $request->query($param)) {
                $q->whereIn($col, (array) $v);
            }
        }

        return $q;
    }
}
