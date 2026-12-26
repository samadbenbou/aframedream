@extends('mail.layout')
@php $button = 'display: inline-block; background:#716B63; color:#F7F5F0; text-decoration: none; padding: 14px 28px; font-size: 14px; letter-spacing: 1px;'; @endphp
@section('content')
    <p style="margin: 0 0 14px;">{{ __('afd.mail.guide_greeting', ['name' => $name], $l) }}</p>
    <p style="margin: 0 0 18px;">{{ $intro }}</p>
    <p style="margin: 0 0 4px; font-size: 18px; font-weight: bold;{{ $cancelled ? ' text-decoration: line-through;' : '' }}">{{ $a->when($l) }}</p>
    <p style="margin: 0 0 22px; font-size: 13px; color:#716B63;">{{ __('afd.booking.mail.timezone', [], $l) }} · {{ __('afd.booking.places.'.$a->place, [], $l) }}@if($a->host) · {{ __('afd.booking.mail.with', ['name' => $a->host->name], $l) }}@endif</p>
    @if($cancelled)
        <p style="margin: 0 0 22px; text-align: center;"><a href="{{ $a->bookingUrl() }}" style="{{ $button }}">{{ __('afd.booking.mail.again', [], $l) }}</a></p>
    @else
        @if($a->video_link)
            <p style="margin: 0 0 10px; text-align: center;"><a href="{{ $a->video_link }}" style="{{ $button }}">{{ __('afd.booking.mail.join', [], $l) }}</a></p>
            <p style="margin: 0 0 22px; font-size: 13px; color:#716B63; text-align: center;">{{ __('afd.booking.mail.join_help', [], $l) }}</p>
        @endif
        <p style="margin: 0 0 22px;"><a href="{{ $a->url() }}" style="color:#716B63; font-weight: bold;">{{ __('afd.booking.mail.change', [], $l) }}</a></p>
    @endif
    <p style="margin: 0;">{{ __('afd.mail.regards', [], $l) }}<br>{{ __('afd.mail.team', [], $l) }}</p>
@endsection
