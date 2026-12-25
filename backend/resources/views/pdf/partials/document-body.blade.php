@php
    $isQuote = $kind === 'quotation';
    $title = $t('pdf.'.$kind);
    $unitLabel = fn ($u) => __('afd.units.'.$u, [], $l) !== 'afd.units.'.$u ? __('afd.units.'.$u, [], $l) : $u;
    $hasDiscount = $items->contains(fn ($i) => (float) $i->discount_percent > 0);
@endphp

{{-- Title & meta / client --}}
<table style="margin-top: 2mm;">
    <tr>
        <td style="width: 52%; text-align: {{ $start }}; padding-{{ $end }}: 6mm;">
            <div class="eyebrow">{{ $company['brand'] }}</div>
            <div class="doc-title">{{ $title }}</div>
            <div class="doc-number ltr">{{ $doc->number ?: '— '.$t('pdf.draft').' —' }}</div>
            <table class="meta" style="margin-top: 4mm;">
                <tr><td class="k">{{ $t('pdf.issue_date') }}</td><td>{{ $date($doc->issue_date) }}</td></tr>
                @if($isQuote && $doc->valid_until)
                    <tr><td class="k">{{ $t('pdf.valid_until') }}</td><td>{{ $date($doc->valid_until) }}</td></tr>
                @endif
                @if(! $isQuote && $doc->due_date)
                    <tr><td class="k">{{ $t('pdf.due_date') }}</td><td>{{ $date($doc->due_date) }}</td></tr>
                @endif
                @if(! $isQuote && $doc->quotation)
                    <tr><td class="k">{{ $t('pdf.reference') }}</td><td class="ltr">{{ $doc->quotation->number }}</td></tr>
                @endif
                @if($doc->clientProject)
                    <tr><td class="k">{{ $t('pdf.project') }}</td><td>{{ $doc->clientProject->name }}</td></tr>
                @endif
            </table>
        </td>
        <td class="box" style="width: 48%; vertical-align: top;">
                <div class="eyebrow">{{ $t('pdf.bill_to') }}</div>
                <div style="font-size: 10.5pt; font-weight: bold; margin-top: 1mm;">{{ $client?->company_name ?: $client?->name }}</div>
                @if($client?->company_name && $client?->name)<div>{{ $client->name }}</div>@endif
                @if($client?->address)<div>{!! nl2br(e($client->address)) !!}</div>@endif
                @if($client?->city || $client?->country)<div>{{ trim(($client->city ?? '').' '.($client->country ? '('.$client->country.')' : '')) }}</div>@endif
                @if($client?->email)<div class="small muted">{{ $client->email }}</div>@endif
                @if($client?->phone)<div class="small muted ltr">{{ $client->phone }}</div>@endif
                @if($client?->ice)<div class="small">{{ $t('pdf.ice') }} : <span class="ltr">{{ $client->ice }}</span></div>@endif
                @if($client?->tax_id)<div class="small">{{ $t('pdf.tax_id') }} : <span class="ltr">{{ $client->tax_id }}</span></div>@endif
        </td>
    </tr>
</table>

@if($doc->subject)
    <div style="margin-top: 5mm;"><span class="muted">{{ $t('pdf.subject') }} :</span> <b>{{ $doc->subject }}</b></div>
@endif

{{-- Line items --}}
<table class="items" style="margin-top: 4mm;">
    <thead>
        <tr>
            <th style="width: 5%;">#</th>
            <th style="width: {{ $hasDiscount ? '37%' : '45%' }};">{{ $t('pdf.description') }}</th>
            <th class="num" style="width: 8%; text-align: {{ $end }};">{{ $t('pdf.qty') }}</th>
            <th style="width: 8%;">{{ $t('pdf.unit') }}</th>
            <th class="num" style="width: 13%; text-align: {{ $end }};">{{ $t('pdf.unit_price') }} <span style="font-weight: normal;">({{ $currencyLabel }})</span></th>
            @if($hasDiscount)<th class="num" style="width: 8%; text-align: {{ $end }};">{{ $t('pdf.discount') }}</th>@endif
            <th class="num" style="width: 7%; text-align: {{ $end }};">{{ $t('pdf.vat') }}</th>
            <th class="num" style="width: 14%; text-align: {{ $end }};">{{ $t('pdf.amount_ht') }} <span style="font-weight: normal;">({{ $currencyLabel }})</span></th>
        </tr>
    </thead>
    <tbody>
        @foreach($items as $i => $item)
            <tr class="{{ $i % 2 ? 'alt' : '' }}">
                <td class="muted">{{ $i + 1 }}</td>
                <td>
                    <b>{{ $item->description }}</b>
                    @if($item->details)<div class="details">{!! nl2br(e($item->details)) !!}</div>@endif
                </td>
                <td class="num">{{ $num($item->quantity) }}</td>
                <td>{{ $unitLabel($item->unit) }}</td>
                <td class="num">{{ $amount($item->unit_price) }}</td>
                @if($hasDiscount)<td class="num">{{ (float) $item->discount_percent > 0 ? $num($item->discount_percent).' %' : '—' }}</td>@endif
                <td class="num">{{ $num($item->tax_rate) }} %</td>
                <td class="num">{{ $amount($item->line_total) }}</td>
            </tr>
        @endforeach
    </tbody>
</table>

{{-- VAT breakdown + totals --}}
<table style="margin-top: 5mm;">
    <tr>
        <td style="width: 50%; padding-{{ $end }}: 6mm;">
            @if(count($breakdown))
                <div class="section-title" style="margin-top: 0;">{{ $t('pdf.vat_breakdown') }}</div>
                <table class="vat">
                    <tr><th>{{ $t('pdf.rate') }}</th><th style="text-align: {{ $end }};">{{ $t('pdf.base') }}</th><th style="text-align: {{ $end }};">{{ $t('pdf.tax') }}</th></tr>
                    @foreach($breakdown as $row)
                        <tr><td>{{ $num($row['rate']) }} %</td><td style="text-align: {{ $end }};">{{ $money($row['base']) }}</td><td style="text-align: {{ $end }};">{{ $money($row['tax']) }}</td></tr>
                    @endforeach
                </table>
            @endif
        </td>
        <td style="width: 50%;">
            <table class="totals">
                @if((float) $doc->discount_total > 0)
                    <tr><td class="k">{{ $t('pdf.subtotal') }}</td><td class="v">{{ $money($doc->subtotal) }}</td></tr>
                    @if((float) $doc->discount_total > (float) $doc->coupon_discount)
                        <tr><td class="k">{{ $t('pdf.discount_total') }}</td><td class="v">− {{ $money((float) $doc->discount_total - (float) $doc->coupon_discount) }}</td></tr>
                    @endif
                    @if((float) $doc->coupon_discount > 0)
                        <tr><td class="k">{{ $t('pdf.coupon') }} <span class="ltr">{{ $doc->coupon_code }}</span></td><td class="v">− {{ $money($doc->coupon_discount) }}</td></tr>
                    @endif
                @endif
                <tr><td class="k">{{ $t('pdf.total_ht') }}</td><td class="v">{{ $money((float) $doc->subtotal - (float) $doc->discount_total) }}</td></tr>
                <tr><td class="k">{{ $t('pdf.total_tva') }}</td><td class="v">{{ $money($doc->tax_total) }}</td></tr>
                <tr class="grand"><td>{{ $t('pdf.total_ttc') }}</td><td class="v">{{ $money($doc->total) }}</td></tr>
                @if(! $isQuote && (float) $doc->amount_paid > 0)
                    <tr><td class="k">{{ $t('pdf.amount_paid') }}</td><td class="v">{{ $money($doc->amount_paid) }}</td></tr>
                    <tr class="balance"><td>{{ $t('pdf.balance_due') }}</td><td class="v">{{ $money($doc->balance_due) }}</td></tr>
                @endif
            </table>
        </td>
    </tr>
</table>

{{-- Notes, terms, payment --}}
@if($doc->notes)
    <div class="section-title">{{ $t('pdf.notes') }}</div>
    <div>{!! nl2br(e($doc->notes)) !!}</div>
@endif

<div class="section-title">{{ $isQuote ? $t('pdf.terms') : $t('pdf.payment_terms') }}</div>
{{-- Document terms (or the company default terms from settings) win; the computed note is the fallback. --}}
@if($doc->terms)
    <div>{!! nl2br(e($doc->terms)) !!}</div>
@elseif($defaultTerms)
    <div>{!! nl2br(e($defaultTerms)) !!}</div>
@elseif($isQuote)
    <div>{{ $t('pdf.validity_note', ['days' => $validityDays]) }}</div>
@else
    <div>{{ $t('pdf.payment_terms_days', ['days' => $paymentDays]) }}</div>
@endif
<div class="small muted" style="margin-top: 1.5mm;">{{ $t('pdf.currency_note', ['currency' => $doc->currency]) }}</div>

@if(! $isQuote && ($company['bank_name'] || $company['bank_rib']))
    <div class="section-title">{{ $t('pdf.bank_details') }}</div>
    <table class="meta">
        @if($company['bank_name'])<tr><td class="k">{{ $t('pdf.bank') }}</td><td>{{ $company['bank_name'] }}</td></tr>@endif
        @if($company['bank_rib'])<tr><td class="k">{{ $t('pdf.rib') }}</td><td class="ltr">{{ $company['bank_rib'] }}</td></tr>@endif
        @if($company['bank_swift'])<tr><td class="k">{{ $t('pdf.swift') }}</td><td class="ltr">{{ $company['bank_swift'] }}</td></tr>@endif
    </table>
@endif

@if(! $isQuote && $doc->relationLoaded('payments') && $doc->payments->isNotEmpty())
    <div class="section-title">{{ $t('pdf.payments') }}</div>
    <table class="vat">
        @foreach($doc->payments as $p)
            <tr><td>{{ $date($p->paid_at) }}</td><td>{{ __('afd.payment_methods.'.$p->method, [], $l) }}</td><td class="ltr">{{ $p->reference }}</td><td style="text-align: {{ $end }};">{{ $money($p->amount) }}</td></tr>
        @endforeach
    </table>
@endif

@if($isQuote)
    <table class="sign" style="margin-top: 8mm; page-break-inside: avoid;">
        <tr>
            <td style="width: 48%;">{{ $t('pdf.signature_company') }}</td>
            <td style="width: 4%; border: none;"></td>
            <td style="width: 48%;">{{ $t('pdf.signature_client') }}</td>
        </tr>
    </table>
@endif
