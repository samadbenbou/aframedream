@extends('mail.layout')
@section('content')
    <p style="margin: 0 0 14px;">{{ __('afd.mail.guide_greeting', ['name' => $name], $l) }}</p>
    <p style="margin: 0 0 22px;">{{ $body }}</p>
    <p style="margin: 0 0 22px; text-align: center;">
        <a href="{{ $url }}" style="display: inline-block; background:#716B63; color:#F7F5F0; text-decoration: none; padding: 14px 28px; font-size: 14px; letter-spacing: 1px;">{{ $button }}</a>
    </p>
    <p style="margin: 0 0 14px; font-size: 13px; color:#716B63;">{{ __('afd.mail.access_expiry', ['date' => \App\Services\Pdf\DocumentPdfService::date($expires, $l), 'time' => $expires->format('H:i')], $l) }}</p>
    <p style="margin: 0 0 22px; font-size: 13px; color:#716B63;">{{ $ignore }}</p>
    <p style="margin: 0;">{{ __('afd.mail.regards', [], $l) }}<br>{{ __('afd.mail.team', [], $l) }}</p>
@endsection
