@php
    $s = fn (string $key) => $sections[$key]['content'] ?? [];
    $hero = $s('hero');
    $font = $rtl ? $arabicFont : 'montserrat';
    $ls = $rtl ? '0' : '1.8pt';
    $upper = $rtl ? 'none' : 'uppercase';
    $num = 0;
    $chapter = function () use (&$num) { $num++; return str_pad((string) $num, 2, '0', STR_PAD_LEFT); };
    $pagebreak = '<pagebreak margin-left="18mm" margin-right="18mm" margin-top="27mm" margin-bottom="22mm" margin-header="9mm" margin-footer="8mm" odd-header-name="html_guideHeader" odd-header-value="1" odd-footer-name="html_guideFooter" odd-footer-value="1" />';
    $scopeLabel = fn ($scope) => $scope ? (__('afd.guide.scope.'.$scope, [], $l) !== 'afd.guide.scope.'.$scope ? __('afd.guide.scope.'.$scope, [], $l) : $scope) : null;
    $sources = collect($indicators)->merge($series)->map(fn ($i) => ['name' => $i['data']['source'] ?? null, 'url' => $i['data']['source_url'] ?? null])
        ->filter(fn ($x) => $x['name'])->unique('name')->values();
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
    .chapter-num { font-size: 9pt; color: #B0AE8F; letter-spacing: {{ $ls }}; }
    .chapter-title { font-size: 21pt; color: #302E2A; margin: 1mm 0 2mm; }
    .chapter-sub { font-size: 11pt; color: #716B63; margin-bottom: 5mm; }
    .rule { border-bottom: 0.3mm solid #B0AE8F; margin: 3mm 0 6mm; width: 22mm; }
    .lead { font-size: 11pt; color: #4a4741; }
    table.grid { border-collapse: separate; border-spacing: 2.5mm; }
    td.card { background-color: #F7F5F0; border-top: 0.6mm solid #B0AE8F; padding: 4mm 4.5mm; vertical-align: top; }
    .card-title { font-size: 10.5pt; font-weight: bold; color: #302E2A; margin-bottom: 1.5mm; }
    .card-body { font-size: 9pt; color: #4a4741; line-height: 1.5; }
    td.kpi { background-color: #F7F5F0; padding: 3.5mm 4mm; border-{{ $start }}: 0.8mm solid #716B63; vertical-align: top; }
    .kpi-value { font-size: 20pt; color: #716B63; font-weight: bold; line-height: 1.1; }
    .kpi-unit { font-size: 10pt; color: #716B63; }
    .kpi-label { font-size: 8.5pt; color: #302E2A; margin-top: 1.5mm; }
    .kpi-meta { font-size: 7pt; color: #716B63; margin-top: 1mm; }
    .note { font-size: 7.5pt; color: #716B63; }
    .step-num { font-size: 18pt; color: #B0AE8F; font-weight: bold; width: 14mm; }
    .step-title { font-size: 10.5pt; font-weight: bold; }
    .faq-q { font-size: 10pt; font-weight: bold; color: #302E2A; margin-top: 4mm; }
    .faq-a { font-size: 9pt; color: #4a4741; }
    .disclaimer { background-color: #D8CDBA; padding: 4.5mm 5mm; font-size: 8pt; color: #302E2A; line-height: 1.5; }
    .contact-table td { padding: 2mm 0; font-size: 10pt; }
    .ltr { direction: ltr; }
    table { border-collapse: separate; border-spacing: 0; }
</style>
</head>
<body>

<htmlpageheader name="guideHeader">
    <table width="100%" style="border-bottom: 0.3mm solid #D8CDBA; padding-bottom: 2mm;">
        <tr>
            <td style="text-align: {{ $start }}; width: 50%;"><img src="{{ $logo['path'] }}" style="height: 6.5mm;" /> <span style="font-family: montserrat; font-size: 7.5pt; letter-spacing: 2pt; color: #716B63;">&nbsp;A-FRAME DREAM</span></td>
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
<div style="position: fixed; {{ $start }}: 0; top: 0; width: 6mm; height: 297mm; background-color: #716B63;"></div>
<div style="position: fixed; {{ $start }}: 22mm; top: 26mm; width: 166mm;">
    <img src="{{ $logoWhite['path'] }}" style="height: 20mm;" />
    @unless($logoWhite['official'])
        <div style="text-align: {{ $start }}; font-family: montserrat; font-size: 13pt; letter-spacing: 4pt; color: #F7F5F0; margin-top: 3mm;" dir="ltr">A-FRAME</div>
        <div style="text-align: {{ $start }}; font-family: montserrat; font-size: 8pt; letter-spacing: 8pt; color: #B0AE8F;" dir="ltr">DREAM</div>
    @endunless
</div>
<div style="position: fixed; {{ $start }}: 22mm; top: 112mm; width: 160mm;">
    <div style="font-size: 9pt; letter-spacing: {{ $rtl ? '0' : '3pt' }}; text-transform: {{ $upper }}; color: #B0AE8F;">{{ $hero['eyebrow'] ?? $t('kicker') }}</div>
    <div style="font-size: 30pt; line-height: 1.15; color: #F7F5F0; font-weight: bold; margin-top: 5mm;">{{ $hero['title'] ?? $t('title') }}</div>
    @if(! empty($hero['subtitle']))
        <div style="font-size: 12pt; line-height: 1.5; color: #D8CDBA; margin-top: 6mm;">{{ $hero['subtitle'] }}</div>
    @endif
    <div style="border-bottom: 0.4mm solid #B0AE8F; width: 30mm; margin-top: 9mm;"></div>
    <div style="font-size: 10pt; color: #F7F5F0; margin-top: 6mm;">{{ $t('location_line') }}</div>
</div>
<div style="position: fixed; {{ $start }}: 22mm; bottom: 20mm; width: 166mm; font-size: 8.5pt; color: #B0AE8F;">
    {{ $t('edition', ['version' => $version]) }} · {{ $contact['website'] }}<br>
    {{ $contact['email'] }} · <span class="ltr">{{ $contact['phone'] }}</span> · {{ $contact['handle'] }}
</div>

{{-- The cover is written in its own WriteHTML pass so its fixed-position layers use the zero page margins. --}}
<!--AFD:SPLIT-->
{!! $pagebreak !!}

{{-- ============ CONTENTS + WHO WE ARE ============ --}}
<div class="eyebrow">{{ $t('contents') }}</div>
<table width="100%" style="margin: 3mm 0 10mm;">
    @foreach(array_filter([
        $t('who') => true, $t('overview') => true, $t('location') => true,
        $t('market') => count($indicators) || count($series), $t('features') => count($features),
        $t('process') => count($steps), $t('faq') => count($faqs), $t('contact') => true,
    ]) as $label => $on)
        <tr><td style="padding: 1.8mm 0; border-bottom: 0.2mm solid #D8CDBA; font-size: 10.5pt;"><span style="color:#B0AE8F;">{{ str_pad((string) $loop->iteration, 2, '0', STR_PAD_LEFT) }}</span>&nbsp;&nbsp; {{ $label }}</td></tr>
    @endforeach
</table>

@php $who = $s('who'); @endphp
<div class="chapter-num">{{ $chapter() }}</div>
<div class="chapter-title">{{ $who['title'] ?? $t('who') }}</div>
@if(! empty($who['subtitle']))<div class="chapter-sub">{{ $who['subtitle'] }}</div>@endif
<div class="rule"></div>
<div class="lead">{!! $md($who['body'] ?? null) !!}</div>

@if(count($team))
    <table class="grid" width="100%" style="margin-top: 4mm;"><tr>
        @foreach($team as $member)
            <td class="card" style="width: {{ floor(100 / min(3, count($team))) }}%;"><div class="card-title">{{ $member['title'] }}</div><div class="card-body">{!! $md($member['body']) !!}</div></td>
            @if($loop->iteration % 3 === 0 && ! $loop->last)</tr><tr>@endif
        @endforeach
    </tr></table>
@endif

{!! $pagebreak !!}

{{-- ============ PROJECT OVERVIEW ============ --}}
@php $ov = $s('overview'); @endphp
<div class="chapter-num">{{ $chapter() }}</div>
<div class="chapter-title">{{ $ov['title'] ?? $t('overview') }}</div>
@if(! empty($ov['subtitle']))<div class="chapter-sub">{{ $ov['subtitle'] }}</div>@endif
<div class="rule"></div>
<div class="lead">{!! $md($ov['body'] ?? null) !!}</div>

@if(count($highlights))
    <table class="grid" width="100%" style="margin-top: 4mm;">
        @foreach(array_chunk($highlights, 2) as $row)
            <tr>
                @foreach($row as $h)
                    <td class="card" style="width: 50%;"><div class="card-title">{{ $h['title'] }}</div><div class="card-body">{!! $md($h['body']) !!}</div></td>
                @endforeach
                @if(count($row) === 1)<td style="width: 50%;"></td>@endif
            </tr>
        @endforeach
    </table>
@endif

{{-- ============ LOCATION ============ --}}
@php $loc = $s('location'); @endphp
{!! $pagebreak !!}
<div class="chapter-num">{{ $chapter() }}</div>
<div class="chapter-title">{{ $loc['title'] ?? $t('location') }}</div>
<div class="chapter-sub">{{ $loc['subtitle'] ?? $t('location_line') }}</div>
<div class="rule"></div>
<div class="lead">{!! $md($loc['body'] ?? null) !!}</div>
@if(count($location))
    <table class="grid" width="100%" style="margin-top: 3mm;">
        @foreach(array_chunk($location, 3) as $row)
            <tr>
                @foreach($row as $h)
                    <td class="card" style="width: 33.3%;">@if(! empty($h['data']['value']))<div class="kpi-value" style="font-size: 15pt;">{{ $h['data']['value'] }}</div>@endif
                            <div class="card-title">{{ $h['title'] }}</div>
                            <div class="card-body">{!! $md($h['body']) !!}</div></td>
                @endforeach
                @for($i = count($row); $i < 3; $i++)<td></td>@endfor
            </tr>
        @endforeach
    </table>
@endif

{{-- ============ MARKET ============ --}}
@if(count($indicators) || count($series))
    {!! $pagebreak !!}
    @php $mk = $s('market'); @endphp
    <div class="chapter-num">{{ $chapter() }}</div>
    <div class="chapter-title">{{ $mk['title'] ?? $t('market') }}</div>
    @if(! empty($mk['subtitle']))<div class="chapter-sub">{{ $mk['subtitle'] }}</div>@endif
    <div class="rule"></div>
    <div class="lead">{!! $md($mk['body'] ?? null) !!}</div>

    @if(count($indicators))
        <table class="grid" width="100%" style="margin-top: 3mm;">
            @foreach(array_chunk($indicators, 3) as $row)
                <tr>
                    @foreach($row as $k)
                        @php $d = $k['data']; @endphp
                        <td class="kpi" style="width: 33.3%;"><div class="kpi-value ltr">{{ $d['value'] ?? '' }} <span class="kpi-unit">{{ $d['unit'] ?? '' }}</span></div>
                                <div class="kpi-label">{{ $k['title'] }}</div>
                                <div class="kpi-meta">{{ implode(' · ', array_filter([$scopeLabel($d['scope'] ?? null), $d['year'] ?? null, $d['change'] ?? null])) }}</div>
                                @if(! empty($d['source']))<div class="kpi-meta">{{ $t('source') }} : {{ $d['source'] }}</div>@endif</td>
                    @endforeach
                    @for($i = count($row); $i < 3; $i++)<td></td>@endfor
                </tr>
            @endforeach
        </table>
    @endif

    @foreach($series as $i => $serie)
        @if($charts[$i] ?? null)
            <div style="margin-top: 6mm; page-break-inside: avoid;">
                <div class="card-title">{{ $serie['title'] }} @if(! empty($serie['data']['unit']))<span class="note">({{ $serie['data']['unit'] }})</span>@endif</div>
                @if($serie['body'])<div class="card-body">{!! $md($serie['body']) !!}</div>@endif
                <img src="{{ $charts[$i] }}" style="width: 160mm; margin-top: 2mm;" />
                @if(! empty($serie['data']['source']))<div class="note">{{ $t('source') }} : {{ $serie['data']['source'] }}</div>@endif
            </div>
        @endif
    @endforeach

    @if($sources->isNotEmpty())
        <div class="note" style="margin-top: 6mm;"><b>{{ $t('sources') }}</b><br>
            @foreach($sources as $src){{ $src['name'] }}@if($src['url']) — <span class="ltr">{{ $src['url'] }}</span>@endif<br>@endforeach
        </div>
    @endif
@endif

{{-- ============ FEATURES ============ --}}
@if(count($features))
    {!! $pagebreak !!}
    @php $ft = $s('features'); @endphp
    <div class="chapter-num">{{ $chapter() }}</div>
    <div class="chapter-title">{{ $ft['title'] ?? $t('features') }}</div>
    @if(! empty($ft['subtitle']))<div class="chapter-sub">{{ $ft['subtitle'] }}</div>@endif
    <div class="rule"></div>
    @if(! empty($ft['body']))<div class="lead">{!! $md($ft['body']) !!}</div>@endif
    <table class="grid" width="100%" style="margin-top: 3mm;">
        @foreach(array_chunk($features, 2) as $row)
            <tr>
                @foreach($row as $f)
                    <td class="card" style="width: 50%;"><div class="card-title">{{ $f['title'] }}</div><div class="card-body">{!! $md($f['body']) !!}</div></td>
                @endforeach
                @if(count($row) === 1)<td style="width: 50%;"></td>@endif
            </tr>
        @endforeach
    </table>
    <div class="note" style="margin-top: 2mm;">{{ $t('study_cta') }}</div>
@endif

{{-- ============ PROCESS ============ --}}
@if(count($steps))
    @php $pr = $s('process'); @endphp
    {!! $pagebreak !!}
    <div class="chapter-num">{{ $chapter() }}</div>
    <div class="chapter-title">{{ $pr['title'] ?? $t('process') }}</div>
    @if(! empty($pr['subtitle']))<div class="chapter-sub">{{ $pr['subtitle'] }}</div>@endif
    <div class="rule"></div>
    <table width="100%">
        @foreach($steps as $step)
            <tr style="page-break-inside: avoid;">
                <td class="step-num" style="vertical-align: top; padding: 2.5mm 0; border-bottom: 0.2mm solid #D8CDBA;">{{ str_pad((string) $loop->iteration, 2, '0', STR_PAD_LEFT) }}</td>
                <td style="vertical-align: top; padding: 2.5mm 0; border-bottom: 0.2mm solid #D8CDBA;">
                    <div class="step-title">{{ $step['title'] }}</div>
                    @if($step['body'])<div class="card-body">{!! $md($step['body']) !!}</div>@endif
                </td>
            </tr>
        @endforeach
    </table>
@endif

{{-- ============ FAQ ============ --}}
@if(count($faqs))
    {!! $pagebreak !!}
    <div class="chapter-num">{{ $chapter() }}</div>
    <div class="chapter-title">{{ $s('faq')['title'] ?? $t('faq') }}</div>
    <div class="rule"></div>
    @foreach($faqs as $f)
        <div style="page-break-inside: avoid;">
            <div class="faq-q">{{ $f['q'] }}</div>
            <div class="faq-a">{!! $md($f['a']) !!}</div>
        </div>
    @endforeach
@endif

{{-- ============ CONTACT + DISCLAIMER ============ --}}
{!! $pagebreak !!}
@php $cta = $s('cta'); $disc = $s('disclaimer'); @endphp
<div class="chapter-num">{{ $chapter() }}</div>
<div class="chapter-title">{{ $cta['title'] ?? $t('contact') }}</div>
@if(! empty($cta['subtitle']))<div class="chapter-sub">{{ $cta['subtitle'] }}</div>@endif
<div class="rule"></div>
@if(! empty($cta['body']))<div class="lead">{!! $md($cta['body']) !!}</div>@endif

<table class="contact-table" width="100%" style="margin-top: 4mm;">
    <tr><td style="width: 30%; color: #716B63;">{{ __('afd.pdf.email', [], $l) }}</td><td><a href="mailto:{{ $contact['email'] }}">{{ $contact['email'] }}</a></td></tr>
    <tr><td style="color: #716B63;">{{ __('afd.pdf.whatsapp', [], $l) }}</td><td class="ltr"><a href="https://wa.me/{{ $contact['whatsapp'] }}">{{ $contact['phone'] }}</a></td></tr>
    <tr><td style="color: #716B63;">{{ __('afd.pdf.address', [], $l) }}</td><td>{{ $contact['address'] }}</td></tr>
    <tr><td style="color: #716B63;">{{ __('afd.pdf.website', [], $l) }}</td><td class="ltr">{{ $contact['website'] }} · {{ $contact['handle'] }}</td></tr>
</table>

<div class="disclaimer" style="margin-top: 12mm;">
    <b>{{ $disc['title'] ?? $t('disclaimer_title') }}</b><br>
    @if(! empty($disc['body'])){!! $md($disc['body']) !!}@else{{ $t('disclaimer') }}@endif
</div>
<div class="note" style="margin-top: 4mm;">{{ $t('generated', ['date' => $generatedOn]) }} · {{ $t('edition', ['version' => $version]) }}</div>
</body>
</html>
