@php
    $legal = array_filter([
        $company['name'].($company['legal_form'] ? ' '.$company['legal_form'] : ''),
        $company['capital'] ? $t('pdf.capital').' '.$company['capital'] : null,
        $company['ice'] ? $t('pdf.ice').' '.$company['ice'] : null,
        $company['rc'] ? $t('pdf.rc').' '.$company['rc'] : null,
        $company['if'] ? $t('pdf.if').' '.$company['if'] : null,
        $company['patente'] ? $t('pdf.patente').' '.$company['patente'] : null,
        $company['cnss'] ? $t('pdf.cnss').' '.$company['cnss'] : null,
    ]);
@endphp
<div class="footer-legal">
    {{ implode(' · ', $legal) }}<br>
    @if($company['footer_note']){{ $company['footer_note'] }}@else{{ $company['address'] }} · {{ $company['email'] }} · <span class="ltr">{{ $company['phone'] }}</span>@endif
    @if($forPdf)<br>{{ $t('pdf.page') }} {PAGENO} {{ $t('pdf.of') }} {nbpg}@endif
</div>
