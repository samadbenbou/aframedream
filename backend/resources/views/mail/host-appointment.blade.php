@extends('mail.layout')
@php $button = 'display: inline-block; background:#716B63; color:#F7F5F0; text-decoration: none; padding: 14px 28px; font-size: 14px; letter-spacing: 1px;'; @endphp
@section('content')
    <p style="margin: 0 0 14px;">{{ $title }}</p>
    <p style="margin: 0 0 4px; font-size: 18px; font-weight: bold;{{ $ended ? ' text-decoration: line-through;' : '' }}">{{ $a->when($l) }}</p>
    <p style="margin: 0 0 18px; font-size: 13px; color:#716B63;">{{ __('afd.booking.places.'.$a->place, [], $l) }} · {{ __('afd.booking.topics.'.$a->topic, [], $l) }} · <span dir="ltr">{{ $a->reference }}</span></p>
    <p style="margin: 0 0 18px;"><strong>{{ $a->full_name }}</strong><br><span dir="ltr">{{ $a->phone }}</span><br><a href="mailto:{{ $a->email }}" style="color:#716B63;">{{ $a->email }}</a></p>
    @if($a->message)<p style="margin: 0 0 22px; white-space: pre-line;">“{{ $a->message }}”</p>@endif
    @if($a->video_link && ! $ended)
        <p style="margin: 0 0 10px; text-align: center;"><a href="{{ $a->video_link }}" style="{{ $button }}">{{ __('afd.booking.mail.join', [], $l) }}</a></p>
        @if($a->hasOwnRoom())<p style="margin: 0 0 22px; font-size: 13px; color:#716B63; text-align: center;">{{ __('afd.booking.mail.host_help', [], $l) }}</p>@endif
    @endif
    <p style="margin: 0;"><a href="{{ $url }}" style="color:#716B63; font-weight: bold;">{{ __('afd.mail.view_in_dashboard', [], $l) }}</a></p>
@endsection
