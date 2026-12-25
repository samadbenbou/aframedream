<html lang="{{ $l }}" dir="{{ $rtl ? 'rtl' : 'ltr' }}">
<head>
    <meta charset="utf-8">
    <style>
        @include('pdf.partials.document-styles')
        .contract { font-size: 10pt; line-height: 1.6; }
        .contract h3 { font-size: 12.5pt; margin: 5mm 0 1.5mm; }
        .contract h4 { font-size: 10.5pt; margin: 4mm 0 1mm; }
        .contract p { margin: 0 0 2.5mm; }
        .contract li { margin-bottom: 1mm; }
        .sig td { width: 50%; border: 0.3mm solid #D8CDBA; padding: 3.5mm; font-size: 8pt; }
        .proof { font-size: 7pt; color: #716B63; margin-top: 3mm; }
    </style>
</head>
<body>
<htmlpageheader name="docHeader">@include('pdf.partials.document-header')</htmlpageheader>
<htmlpagefooter name="docFooter">@include('pdf.partials.document-footer')</htmlpagefooter>
<sethtmlpageheader name="docHeader" value="on" show-this-page="1" />
<sethtmlpagefooter name="docFooter" value="on" />

<div style="margin-top: 6mm;">
    <div class="doc-title" style="font-size: 17pt;">{{ $c->title }}</div>
    <div class="doc-number ltr">{{ $c->reference }}</div>
</div>
<div class="contract" style="margin-top: 5mm;">{!! $body !!}</div>

<table class="sig" style="margin-top: 8mm; page-break-inside: avoid;">
    <tr>
        <td>
            <b>{{ $company['name'] }}</b><br>
            @if($c->company_signed_at)
                {{ $c->company_signed_name }}<br><span class="ltr">{{ $at($c->company_signed_at) }}</span><br>
                @if($companySignature)<img src="{{ $companySignature }}" style="height: 20mm;" />@endif
            @else
                <span class="muted">{{ $t('contracts.not_signed_yet') }}</span><br><br><br><br>
            @endif
        </td>
        <td>
            <b>{{ $c->signer_name }}</b><br>
            @if($c->signed_at)
                {{ $c->signed_name }}<br><span class="ltr">{{ $at($c->signed_at) }}</span><br>
                @if($signature)<img src="{{ $signature }}" style="height: 20mm;" />@endif
            @else
                <span class="muted">{{ $t('contracts.not_signed_yet') }}</span><br><br><br><br>
            @endif
        </td>
    </tr>
</table>
@if($c->signed_at)
    <div class="proof">
        {{ $t('contracts.proof', ['date' => $at($c->signed_at), 'ip' => $c->signer_ip ?: '—']) }}<br>
        SHA-256 : <span class="ltr">{{ $c->content_hash }}</span>
    </div>
@endif
</body>
</html>
