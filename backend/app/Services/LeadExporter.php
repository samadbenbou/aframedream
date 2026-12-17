<?php

namespace App\Services;

use App\Models\Lead;
use Illuminate\Database\Eloquent\Builder;
use Symfony\Component\HttpFoundation\StreamedResponse;

/** Streams leads as an Excel-friendly CSV (UTF-8 BOM, ";" delimiter). */
class LeadExporter
{
    public function stream(Builder $query, string $uiLocale = 'fr'): StreamedResponse
    {
        $filename = 'aframedream-leads-'.now()->format('Y-m-d-His').'.csv';

        return response()->streamDownload(function () use ($query, $uiLocale) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, [
                'Reference', 'Date', 'Type', 'Source', 'Status', 'Full name', 'Email', 'Phone', 'Country', 'City', 'Language',
                'Service', 'Project location', 'Budget', 'Investment interest', 'Message', 'Preferred meeting', 'Assigned to',
                'Consent at', 'Privacy version', 'Guide downloads', 'UTM source', 'UTM campaign', 'Page URL',
            ], ';');
            $query->with(['service', 'assignee'])->withSum('guideDownloads as guide_download_total', 'download_count')
                ->chunk(500, function ($leads) use ($out, $uiLocale) {
                    foreach ($leads as $lead) {
                        /** @var Lead $lead */
                        fputcsv($out, array_map([$this, 'safe'], [
                            $lead->reference,
                            $lead->created_at?->format('Y-m-d H:i'),
                            __('afd.lead_types.'.$lead->type, [], $uiLocale),
                            __('afd.sources.'.$lead->source, [], $uiLocale),
                            __('afd.lead_statuses.'.$lead->status, [], $uiLocale),
                            $lead->full_name,
                            $lead->email,
                            $lead->phone,
                            $lead->country ? Countries::name($lead->country, $uiLocale) : '',
                            $lead->city,
                            strtoupper($lead->locale),
                            $lead->service?->tr('title', $uiLocale, true),
                            $lead->project_location,
                            OptionLabels::label($lead->budget_range, $uiLocale),
                            OptionLabels::label($lead->investment_interest, $uiLocale, ['investment_interests']),
                            $lead->message,
                            $lead->preferred_meeting_at?->format('Y-m-d H:i'),
                            $lead->assignee?->name,
                            $lead->consent_at?->format('Y-m-d H:i'),
                            $lead->privacy_version,
                            (int) ($lead->guide_download_total ?? 0),
                            $lead->utm['utm_source'] ?? '',
                            $lead->utm['utm_campaign'] ?? '',
                            $lead->page_url,
                        ]), ';');
                    }
                });
            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /** Neutralise spreadsheet formula injection. */
    public function safe(mixed $value): string
    {
        $value = (string) ($value ?? '');

        return preg_match('/^[=+\-@\t\r]/', $value) ? "'".$value : $value;
    }
}
