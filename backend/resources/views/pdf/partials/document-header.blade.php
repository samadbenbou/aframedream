<table class="header-line">
    <tr>
        <td style="width: 50%; text-align: {{ $start }};">
            @if($forPdf)
                <img src="{{ $logo['path'] }}" style="height: 11mm;" />
            @else
                <img src="{{ $logo['src'] }}" style="height: 11mm;" alt="A-FRAME DREAM" />
            @endif
        </td>
        <td style="width: 50%; text-align: {{ $end }};" class="small muted">
            <b style="color:#302E2A;">{{ $company['name'] }}</b><br>
            {{ $company['address'] }}<br>
            <span class="ltr">{{ $company['phone'] }}</span> · {{ $company['email'] }}<br>
            {{ $company['website'] }}
        </td>
    </tr>
</table>
