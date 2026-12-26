@extends('mail.layout')
@section('content')
    <p style="margin: 0 0 14px;">{{ __('afd.mail.guide_greeting', ['name' => $name], $l) }}</p>
    <p style="margin: 0 0 22px;">{{ __('afd.mail.guide_body', [], $l) }}</p>
    <p style="margin: 0 0 22px; text-align: center;">
        <a href="{{ $url }}" style="display: inline-block; background:#716B63; color:#F7F5F0; text-decoration: none; padding: 14px 28px; font-size: 14px; letter-spacing: 1px;">{{ __('afd.mail.guide_button', [], $l) }}</a>
    </p>
    <p style="margin: 0 0 14px; font-size: 13px; color:#716B63;">{{ __('afd.mail.guide_expiry', ['date' => \App\Services\Pdf\DocumentPdfService::date($expires, $l)], $l) }}</p>
    <p style="margin: 0 0 22px;">{{ __('afd.mail.guide_followup', [], $l) }}</p>
    <p style="margin: 0 0 22px;">
        <a href="https://wa.me/{{ $contact['whatsapp'] }}" style="color:#716B63; font-weight: bold;">{{ __('afd.mail.talk', [], $l) }}: WhatsApp <span dir="ltr">{{ $contact['phone'] }}</span></a>
    </p>
    <p style="margin: 0;">{{ __('afd.mail.regards', [], $l) }}<br>{{ __('afd.mail.team', [], $l) }}</p>
@endsection
