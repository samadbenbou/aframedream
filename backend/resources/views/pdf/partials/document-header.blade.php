<table class="header-line">
    <tr>
        <td style="width: 50%; text-align: {{ $start }};">
            <table style="width:auto;"><tr>
                <td style="width: 15mm; vertical-align: middle;">
                    @if($forPdf)
                        <img src="{{ $logo['path'] }}" style="height: {{ $logo['official'] ? '12mm' : '10mm' }};" />
                    @else
                        <img src="{{ $logo['src'] }}" style="height: {{ $logo['official'] ? '12mm' : '10mm' }};" alt="A-FRAME DREAM" />
                    @endif
                </td>
                @unless($logo['official'])
                <td style="vertical-align: middle; padding-{{ $start }}: 2mm;" dir="ltr">
                    <div style="font-size: 11pt; font-weight: bold; letter-spacing: 2.6pt; color: #716B63; font-family: {{ $forPdf ? 'montserrat' : 'Montserrat, Arial, sans-serif' }};">A-FRAME</div>
                    <div style="font-size: 7.5pt; letter-spacing: 5pt; color: #B0AE8F; font-family: {{ $forPdf ? 'montserrat' : 'Montserrat, Arial, sans-serif' }};">DREAM</div>
                </td>
                @endunless
            </tr></table>
        </td>
        <td style="width: 50%; text-align: {{ $end }};" class="small muted">
            <b style="color:#302E2A;">{{ $company['name'] }}</b><br>
            {{ $company['address'] }}<br>
            <span class="ltr">{{ $company['phone'] }}</span> · {{ $company['email'] }}<br>
            {{ $company['website'] }}
        </td>
    </tr>
</table>
