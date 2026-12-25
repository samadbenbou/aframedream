<html lang="{{ $l }}" dir="{{ $rtl ? 'rtl' : 'ltr' }}">
<head>
    <meta charset="utf-8">
    <style>
        @include('pdf.partials.document-styles')
    </style>
</head>
<body>
<htmlpageheader name="docHeader">@include('pdf.partials.document-header')</htmlpageheader>
<htmlpagefooter name="docFooter">@include('pdf.partials.document-footer')</htmlpagefooter>
<sethtmlpageheader name="docHeader" value="on" show-this-page="1" />
<sethtmlpagefooter name="docFooter" value="on" />

<table style="margin-top: 6mm;">
    <tr>
        <td style="width: 76%;">
            <div class="eyebrow">{{ $t('client_sheet.title') }}</div>
            <div class="doc-title" style="font-size: 18pt;">{{ $client->display_name }}</div>
            <div class="doc-number ltr">{{ $client->reference }}</div>
            <table class="meta" style="margin-top: 4mm;">
                @if($client->company_name)<tr><td class="k">{{ $t('client_sheet.contact') }}</td><td>{{ $client->name }}</td></tr>@endif
                @if($client->phone)<tr><td class="k">{{ $t('client_sheet.phone') }}</td><td><span class="ltr">{{ $client->phone }}</span></td></tr>@endif
                @if($client->email)<tr><td class="k">{{ $t('client_sheet.email') }}</td><td><span class="ltr">{{ $client->email }}</span></td></tr>@endif
                @if($address = implode(', ', array_filter([$client->address, $client->city, $client->country])))<tr><td class="k">{{ $t('client_sheet.address') }}</td><td>{{ $address }}</td></tr>@endif
                @if($client->ice)<tr><td class="k">{{ $t('pdf.ice') }}</td><td><span class="ltr">{{ $client->ice }}</span></td></tr>@endif
                <tr><td class="k">{{ $t('client_sheet.since') }}</td><td>{{ $date($client->created_at) }}</td></tr>
            </table>
        </td>
        <td style="width: 24%; text-align: {{ $end }};">
            <img src="{{ $qr }}" style="width: 32mm;" /><br>
            <span class="small muted">{{ $t('client_sheet.scan') }}</span>
        </td>
    </tr>
</table>

<div class="section-title">{{ $t('client_sheet.projects') }}</div>
@if($projects->isEmpty())
    <div class="muted">{{ $t('client_sheet.none') }}</div>
@else
    <table class="items">
        <tr><th>{{ $t('pdf.project') }}</th><th style="width: 32%;">{{ $t('client_sheet.address') }}</th><th class="num" style="width: 16%; text-align: {{ $end }};">{{ $t('client_sheet.progress') }}</th></tr>
        @foreach($projects as $p)
            <tr><td>{{ $p->name }}</td><td>{{ $p->location ?: '—' }}</td><td class="num">{{ (int) $p->progress }} %</td></tr>
        @endforeach
    </table>
@endif

@foreach(['quotes' => ['quotation', $quotations], 'invoices' => ['invoice', $invoices]] as $title => [$kind, $documents])
    @if($documents !== null)
        <div class="section-title">{{ $t('client_sheet.'.$title) }}</div>
        @if($documents->isEmpty())
            <div class="muted">{{ $t('client_sheet.none') }}</div>
        @else
            <table class="items">
                <tr><th style="width: 26%;">{{ $t('pdf.number') }}</th><th style="width: 26%;">{{ $t('pdf.issue_date') }}</th><th>{{ $t('client_sheet.status') }}</th><th class="num" style="width: 24%; text-align: {{ $end }};">{{ $t('pdf.total_ttc') }}</th></tr>
                @foreach($documents as $d)
                    <tr><td><span class="ltr">{{ $d->number }}</span></td><td>{{ $date($d->issue_date) }}</td><td>{{ $t($kind.'_statuses.'.$d->status) }}</td><td class="num">{{ $money($d->total, $d->currency) }}</td></tr>
                @endforeach
            </table>
        @endif
    @endif
@endforeach

@foreach($balances ?? [] as $currency => $b)
    <table style="width: 100%; margin-top: 5mm;"><tr><td style="width: 50%;"></td><td style="width: 50%;">
    <table class="totals" style="width: 100%;">
        <tr><td class="k">{{ $t('client_sheet.invoiced') }}</td><td class="v">{{ $money($b['invoiced'], $currency) }}</td></tr>
        <tr><td class="k">{{ $t('client_sheet.paid') }}</td><td class="v">{{ $money($b['paid'], $currency) }}</td></tr>
        <tr class="balance"><td>{{ $t('client_sheet.balance') }}</td><td class="v">{{ $money(max(0, $b['invoiced'] - $b['paid']), $currency) }}</td></tr>
    </table></td></tr></table>
@endforeach
</body>
</html>
