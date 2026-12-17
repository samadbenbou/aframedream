<!DOCTYPE html>
<html lang="{{ $l }}" dir="{{ $rtl ? 'rtl' : 'ltr' }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="robots" content="noindex, nofollow">
    <title>{{ __('afd.pdf.'.$kind, [], $l) }} {{ $doc->number }}</title>
    <style>
        @page { size: A4; margin: 14mm 16mm 16mm; }
        html { background: #e9e5dd; }
        body { margin: 0; }
        .sheet { background: #fff; width: 210mm; min-height: 297mm; margin: 10mm auto; padding: 14mm 16mm 16mm; box-sizing: border-box; box-shadow: 0 2px 18px rgba(48,46,42,.12); position: relative; }
        .toolbar { text-align: center; margin: 6mm 0 0; font-family: Montserrat, Arial, sans-serif; }
        .toolbar button { background: #716B63; color: #F7F5F0; border: 0; padding: 10px 22px; font-size: 13px; letter-spacing: .06em; cursor: pointer; }
        .doc-footer { margin-top: 10mm; }
        @media print {
            html { background: none; }
            .sheet { margin: 0; box-shadow: none; padding: 0; width: auto; min-height: auto; }
            .toolbar { display: none; }
        }
        @include('pdf.partials.document-styles')
        @if($doc->status === 'draft' || $doc->status === 'cancelled')
        .sheet::before { content: "{{ mb_strtoupper(__('afd.pdf.'.($doc->status === 'draft' ? 'draft' : 'cancelled'), [], $l)) }}"; position: absolute; top: 40%; left: 0; right: 0; text-align: center; font-size: 72pt; color: rgba(113,107,99,.07); transform: rotate(-30deg); pointer-events: none; }
        @endif
    </style>
</head>
<body>
<div class="toolbar"><button type="button" onclick="window.print()">{{ __('afd.pdf.print', [], $l) }}</button></div>
<div class="sheet">
    @include('pdf.partials.document-header')
    @include('pdf.partials.document-body')
    <div class="doc-footer">@include('pdf.partials.document-footer')</div>
</div>
<script>window.addEventListener('load', function () { setTimeout(function () { window.print(); }, 300); });</script>
</body>
</html>
