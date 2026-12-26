@php $contact = \App\Support\Cms\ContactDetails::for($l); @endphp
<!DOCTYPE html>
<html lang="{{ $l }}" dir="{{ $rtl ? 'rtl' : 'ltr' }}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>A-FRAME DREAM</title>
</head>
<body style="margin:0; padding:0; background:#F7F5F0; font-family: {!! $rtl ? "Tahoma, 'Segoe UI', Arial, sans-serif" : "Montserrat, 'Helvetica Neue', Arial, sans-serif" !!}; color:#302E2A;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F7F5F0; padding: 32px 12px;">
    <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width: 580px; background:#FFFFFF; border:1px solid #E4DED3;" dir="{{ $rtl ? 'rtl' : 'ltr' }}">
            <tr><td style="padding: 28px 36px 18px; border-bottom: 1px solid #D8CDBA; text-align: {{ $rtl ? 'right' : 'left' }};">
                <a href="{{ $contact['website_url'] }}"><img src="{{ $message->embed(\App\Services\Pdf\Brand::path()) }}" alt="A-FRAME DREAM" width="160" style="display: block; width: 160px; height: auto; border: 0;"></a>
            </td></tr>
            <tr><td style="padding: 28px 36px 32px; font-size: 15px; line-height: 1.65; text-align: {{ $rtl ? 'right' : 'left' }};">
                @yield('content')
            </td></tr>
            <tr><td style="padding: 18px 36px; background:#302E2A; color:#D8CDBA; font-size: 12px; line-height: 1.6; text-align: center;">
                {{ $contact['address'] }}<br>
                <a href="https://wa.me/{{ $contact['whatsapp'] }}" style="color:#F7F5F0;"><span dir="ltr">{{ $contact['phone'] }}</span></a> ·
                <a href="mailto:{{ $contact['email'] }}" style="color:#F7F5F0;">{{ $contact['email'] }}</a> ·
                <a href="{{ $contact['website_url'] }}" style="color:#F7F5F0;">{{ $contact['website'] }}</a>
                @if($contact['social'])
                    <br><span dir="ltr">{{ $contact['handle'] }}</span><br>
                    @foreach($contact['social'] as $network => $link)<a href="{{ $link }}" style="color:#F7F5F0;">{{ $network }}</a>@if(! $loop->last) · @endif @endforeach
                @endif
                @if($unsubscribe ?? null)
                    <br><br><a href="{{ $unsubscribe }}" style="color:#D8CDBA;">{{ __('afd.unsubscribe.link', [], $l) }}</a>
                @endif
            </td></tr>
        </table>
    </td></tr>
</table>
</body>
</html>
