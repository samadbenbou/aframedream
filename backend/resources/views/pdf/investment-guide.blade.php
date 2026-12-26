@php
    $s = fn (string $key) => $sections[$key]['content'] ?? [];
    $hero = $s('hero');
    $font = $rtl ? $arabicFont : \App\Services\Pdf\MpdfFactory::latinFont();
    $ls = $rtl ? '0' : '1.8pt';
    $upper = $rtl ? 'none' : 'uppercase';
    $pagebreak = '<pagebreak margin-left="18mm" margin-right="18mm" margin-top="25mm" margin-bottom="18mm" margin-header="9mm" margin-footer="8mm" odd-header-name="html_guideHeader" odd-header-value="1" odd-footer-name="html_guideFooter" odd-footer-value="1" />';
@endphp
<html lang="{{ $l }}" dir="{{ $rtl ? 'rtl' : 'ltr' }}">
<head>
<meta charset="utf-8">
<style>
    body { font-family: {{ $font }}; color: #302E2A; font-size: 10pt; line-height: 1.6; }
    h1, h2, h3, h4 { font-weight: bold; margin: 0; }
    p { margin: 0 0 3mm 0; }
    ul, ol { margin: 0 0 3mm 0; padding-{{ $start }}: 5mm; }
    li { margin-bottom: 1.2mm; }
    a { color: #716B63; text-decoration: none; }
    .eyebrow { font-size: 7.5pt; letter-spacing: {{ $ls }}; text-transform: {{ $upper }}; color: #716B63; }
    .title { font-size: 19pt; font-weight: bold; color: #302E2A; margin: 1mm 0 2mm; line-height: 1.25; }
    .sub { font-size: 10pt; color: #716B63; margin-bottom: 3mm; }
    .rule { border-bottom: 0.4mm solid #B0AE8F; margin: 2mm 0 4mm; width: 22mm; }
    table.grid { border-collapse: separate; border-spacing: 2.5mm; }
    td.fact { background-color: #F7F5F0; border-{{ $start }}: 0.8mm solid #716B63; padding: 3mm 5mm; vertical-align: top; width: 50%; }
    .fact-value { font-size: 23pt; font-weight: bold; color: #716B63; line-height: 1.2; }
    .text { font-size: 9.5pt; color: #4a4741; line-height: 1.5; }
    .text p { margin: 0; }
    .name { font-size: 11pt; font-weight: bold; color: #302E2A; }
    td.row { vertical-align: top; padding: 1.9mm 0; border-bottom: 0.2mm solid #D8CDBA; }
    .number { font-size: 17pt; font-weight: bold; color: #B0AE8F; width: 12mm; }
    td.stage { width: 50%; vertical-align: top; border: 0.35mm solid #B0AE8F; background-color: #FBFAF7; padding: 2.5mm 3mm; }
    .stage-fact { font-size: 8.5pt; color: #302E2A; padding: 1.2mm 0 0; }
    .stage-label { font-size: 7.5pt; color: #716B63; }
    td.total { background-color: #302E2A; color: #F7F5F0; padding: 3mm 5mm; font-size: 10.5pt; font-weight: bold; }
    td.card { background-color: #F7F5F0; border-top: 0.6mm solid #B0AE8F; padding: 3.5mm 4.5mm; vertical-align: top; width: 50%; }
    .answer, .answer p { font-size: 9pt; line-height: 1.4; color: #4a4741; margin: 0; }
    td.small { padding: 2.2mm 4mm; }
    td.small .text { font-size: 8.5pt; line-height: 1.35; }
    td.region { padding: 1.8mm 3.5mm; }
    td.region .name { font-size: 10pt; line-height: 1.3; }
    td.region .text { font-size: {{ $rtl ? '9.3pt' : '8.3pt' }}; line-height: {{ $rtl ? '1.4' : '1.3' }}; }
    .note { font-size: 7.5pt; color: #716B63; }
    .disclaimer { background-color: #EFE9DE; padding: 4.5mm 5mm; font-size: 8pt; color: #302E2A; line-height: 1.5; }
    .contact td { padding: 1.1mm 0; font-size: 9.5pt; line-height: 1.35; border-bottom: 0.2mm solid #D8CDBA; }
    .ltr { direction: ltr; }
    table { border-collapse: separate; border-spacing: 0; }
</style>
</head>
<body>

<htmlpageheader name="guideHeader">
    <table width="100%" style="border-bottom: 0.3mm solid #D8CDBA; padding-bottom: 2mm;">
        <tr>
            <td style="text-align: {{ $start }}; width: 50%;"><img src="{{ $logo['path'] }}" style="height: 7mm;" /></td>
            <td style="text-align: {{ $end }}; width: 50%;" class="eyebrow">{{ $t('kicker') }}</td>
        </tr>
    </table>
</htmlpageheader>
<htmlpagefooter name="guideFooter">
    <table width="100%" style="font-size: 7pt; color: #716B63;">
        <tr>
            <td style="text-align: {{ $start }}; width: 70%;">{{ $t('location_line') }} · {{ $contact['website'] }}</td>
            <td style="text-align: {{ $end }}; width: 30%;">{PAGENO} / {nbpg}</td>
        </tr>
    </table>
</htmlpagefooter>

{{-- ============ COVER ============ --}}
<div style="position: fixed; left: 0; top: 0; width: 210mm; height: 297mm; background-color: #302E2A;"></div>
@if($cover)
    <div style="position: fixed; left: 0; top: 0; width: 210mm; height: 131.25mm;"><img src="{{ $cover }}" style="width: 210mm; height: 131.25mm;" /></div>
@endif
<div style="position: fixed; {{ $start }}: 22mm; top: 146mm; width: 166mm;"><img src="{{ $logoWhite['path'] }}" style="height: 13mm;" /></div>
<div style="position: fixed; {{ $start }}: 22mm; top: 172mm; width: 166mm;">
    <div style="font-size: 10pt; letter-spacing: {{ $ls }}; text-transform: {{ $upper }}; color: #B0AE8F;">{{ $t('kicker') }}</div>
    <div style="font-size: 27pt; line-height: 1.2; color: #F7F5F0; font-weight: bold; margin-top: 4mm;">{{ $hero['title'] ?? $t('title') }}</div>
    <div style="border-bottom: 0.4mm solid #B0AE8F; width: 30mm; margin-top: 8mm;"></div>
    <div style="font-size: 11pt; color: #D8CDBA; margin-top: 6mm;">{{ $t('location_line') }}</div>
    @if($region)<div style="font-size: 11pt; color: #F7F5F0; font-weight: bold; margin-top: 3mm;">{{ $t('regions.'.$region.'.cover') }}</div>@endif
</div>
<div style="position: fixed; {{ $start }}: 22mm; bottom: 16mm; width: 166mm; font-size: 9pt; color: #B0AE8F;">
    {{ $contact['website'] }} · {{ $contact['email'] }} · <span class="ltr">{{ $contact['phone'] }}</span>
</div>

{{-- The cover is written in its own WriteHTML pass so its fixed-position layers use the zero page margins. --}}
<!--AFD:SPLIT-->
{!! $pagebreak !!}

{{-- ============ FIGURES + HOW IT WORKS ============ --}}
@php $brief = $s('brief'); $model = $s('model'); @endphp
@if(count($facts))
    <div class="title">{{ $brief['title'] ?? $t('title') }}</div>
    <div class="rule"></div>
    <table class="grid" width="100%" style="margin-bottom: 4mm;">
        @foreach(array_chunk($facts, 2) as $row)
            <tr>
                @foreach($row as $fact)
                    <td class="fact"><div class="fact-value">{{ $fact['title'] }}</div><div class="text">{!! $md($fact['body']) !!}</div></td>
                @endforeach
                @if(count($row) === 1)<td style="width: 50%;"></td>@endif
            </tr>
        @endforeach
    </table>
@endif
@if(! empty($model['items']))
    <div class="title">{{ $model['title'] ?? '' }}</div>
    <div class="rule"></div>
    <table width="100%">
        @foreach($model['items'] as $item)
            <tr>
                <td class="row number">{{ $loop->iteration }}</td>
                <td class="row"><div class="name">{{ $item['title'] ?? '' }}</div><div class="text">{{ $item['text'] ?? '' }}</div></td>
            </tr>
        @endforeach
    </table>
@endif

@if(count($land))
    @php $where = $s('land'); @endphp
    <div class="title" style="margin-top: 6mm;">{{ $where['title'] ?? '' }}</div>
    <div class="rule"></div>
    <table class="grid" width="100%">
        @foreach(array_chunk($land, 2) as $row)
            <tr>
                @foreach($row as $point)
                    <td class="card small"><div class="name">{{ $point['title'] }}</div><div class="text">{!! $md($point['body']) !!}</div></td>
                @endforeach
                @if(count($row) === 1)<td style="width: 50%;"></td>@endif
            </tr>
        @endforeach
    </table>
@endif

{{-- ============ CONSTRUCTION ============ --}}
@if(count($stages))
    @php $build = $s('build'); @endphp
    {!! $pagebreak !!}
    <div class="title">{{ $build['title'] ?? '' }}</div>
    <div class="sub">{{ $build['subtitle'] ?? '' }}</div>
    <table class="grid" width="100%">
        @foreach(array_chunk($stages, 2) as $row)
            <tr>
                @foreach($row as $stage)
                    <td class="stage">
                        @if($stage['image'])<img src="{{ $stage['image'] }}" style="width: 76mm;" />@endif
                        <div class="name" style="margin-top: 2mm;">{!! $icon($stage['data']['icon'] ?? null) !!} {{ $loop->parent->index * 2 + $loop->iteration }}. {{ $stage['title'] }}</div>
                        <div class="answer">{!! $md($stage['body']) !!}</div>
                        @if($stage['cost'])<div class="stage-fact"><span class="stage-label">{{ $t('cost') }}</span> <b>{{ $stage['cost'] }}</b></div>@endif
                        @if($stage['time'])<div class="stage-fact"><span class="stage-label">{{ $t('time') }}</span> <b>{{ $stage['time'] }}</b></div>@endif
                    </td>
                @endforeach
                @if(count($row) === 1)<td style="width: 50%;"></td>@endif
            </tr>
        @endforeach
    </table>
    @if($total)
        <table class="grid" width="100%"><tr><td class="total">{{ $t('total') }}: {{ $total['cost'] }} · {{ $total['time'] }}</td></tr></table>
    @endif
    @if(! empty($build['note']))<div class="note" style="margin: 0 2.5mm;">{{ $build['note'] }}</div>@endif
@endif

{{-- ============ FROM ABROAD + STEPS ============ --}}
@php $far = $s('abroad'); $process = $s('process'); @endphp
@if(count($regional) || count($abroad) || count($steps))
    {!! $pagebreak !!}
@endif
@if(count($regional))
    <div class="title">{{ $t('regions.'.$region.'.title') }}</div>
    <div class="rule"></div>
    <table class="grid" width="100%">
        @foreach(array_chunk($regional, 2) as $row)
            <tr>
                @foreach($row as $faq)
                    <td class="card region"><div class="name">{{ $faq['q'] }}</div><div class="text">{!! $md($faq['a']) !!}</div></td>
                @endforeach
                @if(count($row) === 1)<td style="width: 50%;"></td>@endif
            </tr>
        @endforeach
    </table>
    <div class="note" style="margin: 0 2.5mm 4mm;">{{ $t('regional_note') }}</div>
@elseif(count($abroad))
    <div class="title">{{ $far['title'] ?? '' }}</div>
    <div class="rule"></div>
    <table class="grid" width="100%">
        @foreach(array_chunk($abroad, 2) as $row)
            <tr>
                @foreach($row as $point)
                    <td class="card"><div class="name">{{ $point['title'] }}</div><div class="text">{!! $md($point['body']) !!}</div></td>
                @endforeach
                @if(count($row) === 1)<td style="width: 50%;"></td>@endif
            </tr>
        @endforeach
    </table>
    @if(! empty($far['note']))<div class="note" style="margin: 0 2.5mm 7mm;">{{ $far['note'] }}</div>@endif
@endif
@if(count($steps))
    <div class="title">{{ $process['title'] ?? '' }}</div>
    <div class="rule"></div>
    <table width="100%">
        @foreach($steps as $step)
            <tr>
                <td class="row number">{{ $loop->iteration }}</td>
                <td class="row"><div class="name">{{ $step['title'] }}</div><div class="text">{!! $md($step['body']) !!}</div></td>
            </tr>
        @endforeach
    </table>
@endif

{{-- ============ QUESTIONS + CONTACT + DISCLAIMER ============ --}}
{!! $pagebreak !!}
@if(count($faqs))
    <div class="title">{{ $s('faq')['title'] ?? '' }}</div>
    <div class="rule"></div>
    @foreach($faqs as $faq)
        <div class="name" style="margin-top: 2.6mm;">{{ $faq['q'] }}</div>
        <div class="answer">{!! $md($faq['a']) !!}</div>
    @endforeach
@endif
<div class="title" style="margin-top: 5mm;">{{ $t('contact') }}</div>
<div class="sub">{{ $s('cta')['body'] ?? '' }}</div>
<table class="contact" width="100%" style="margin-top: 1mm;">
    <tr><td style="width: 32%; color: #716B63;">{{ __('afd.pdf.whatsapp', [], $l) }}</td><td><a href="https://wa.me/{{ $contact['whatsapp'] }}"><span class="ltr" dir="ltr">{{ $contact['phone'] }}</span></a></td></tr>
    <tr><td style="color: #716B63;">{{ __('afd.pdf.email', [], $l) }}</td><td><a href="mailto:{{ $contact['email'] }}">{{ $contact['email'] }}</a></td></tr>
    <tr><td style="color: #716B63;">{{ __('afd.pdf.address', [], $l) }}</td><td>{{ $contact['address'] }}</td></tr>
    <tr><td style="color: #716B63;">{{ __('afd.pdf.website', [], $l) }}</td><td>{{ $contact['website'] }}</td></tr>
    @if($contact['social'])
        <tr><td style="color: #716B63;">{{ $t('social') }}</td><td>@foreach($contact['social'] as $network => $url)<a href="{{ $url }}">{{ $network }}</a>@if(! $loop->last) · @endif @endforeach<br><span class="ltr" dir="ltr">{{ $contact['handle'] }}</span></td></tr>
    @endif
</table>
<div class="disclaimer" style="margin-top: 4mm;">
    <b>{{ $t('disclaimer_title') }}</b><br>
    {{ $t('disclaimer') }}
</div>
<div class="note" style="margin-top: 4mm;">{{ $t('generated', ['date' => $generatedOn]) }} · {{ $t('edition', ['version' => $version]) }}</div>
</body>
</html>
