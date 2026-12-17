@extends('mail.layout')
@section('content')
    <p style="margin: 0 0 14px;">{{ $name ? __('afd.mail.guide_greeting', ['name' => $name], $l) : __('afd.mail.greeting_generic', [], $l) }}</p>
    <p style="margin: 0 0 18px;">{{ $body }}</p>
    @if($customMessage)
        <p style="margin: 0 0 18px; padding: 14px 16px; background:#F7F5F0; border-{{ $rtl ? 'right' : 'left' }}: 3px solid #B0AE8F;">{!! nl2br(e($customMessage)) !!}</p>
    @endif
    <p style="margin: 0;">{{ __('afd.mail.regards', [], $l) }}<br>{{ __('afd.mail.team', [], $l) }}</p>
@endsection
