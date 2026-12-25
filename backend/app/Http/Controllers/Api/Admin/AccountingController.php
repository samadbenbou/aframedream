<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Services\AccountingService;
use App\Services\LeadExporter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Symfony\Component\HttpFoundation\StreamedResponse;

class AccountingController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return response()->json(['data' => $this->service($request)->summary()]);
    }

    /** Journal for the accountant: Excel-friendly CSV (UTF-8, ";" between columns, decimal comma). */
    public function export(Request $request, LeadExporter $csv): StreamedResponse
    {
        $service = $this->service($request);
        $l = $request->user()->locale ?: 'fr';

        return response()->streamDownload(function () use ($service, $csv, $l) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, array_map(fn ($k) => __("afd.accounting.columns.$k", [], $l), ['date', 'journal', 'document', 'account', 'label', 'debit', 'credit']), ';', '"', '');
            $n = fn (float $v) => $v > 0 ? number_format($v, 2, ',', '') : '';
            foreach ($service->entries() as [$date, $journal, $document, $account, $label, $debit, $credit]) {
                fputcsv($out, [Carbon::parse($date)->format('d/m/Y'), $journal, $csv->safe($document), $account, $csv->safe($label), $n($debit), $n($credit)], ';', '"', '');
            }
            fclose($out);
        }, sprintf('journal-%s-%s.csv', $request->query('from'), $request->query('to')), ['Content-Type' => 'text/csv; charset=UTF-8', 'Cache-Control' => 'private, no-store']);
    }

    private function service(Request $request): AccountingService
    {
        $d = $request->validate(['from' => ['required', 'date_format:Y-m-d', 'after:2000-01-01'], 'to' => ['required', 'date_format:Y-m-d', 'after_or_equal:from']]);
        abort_if(Carbon::parse($d['from'])->diffInMonths($d['to']) > 36, 422);

        return new AccountingService($d['from'], $d['to']);
    }
}
