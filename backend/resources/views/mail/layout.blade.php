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
                <span dir="ltr" style="font-size: 15px; font-weight: 600; letter-spacing: 4px; color:#716B63;">A-FRAME</span>
                <span dir="ltr" style="font-size: 11px; letter-spacing: 6px; color:#B0AE8F;">&nbsp;DREAM</span>
            </td></tr>
            <tr><td style="padding: 28px 36px 32px; font-size: 15px; line-height: 1.65; text-align: {{ $rtl ? 'right' : 'left' }};">
                @yield('content')
            </td></tr>
            <tr><td style="padding: 18px 36px; background:#302E2A; color:#D8CDBA; font-size: 12px; line-height: 1.6; text-align: center;">
                {{ __('afd.mail.footer', [], $l) }}
            </td></tr>
        </table>
    </td></tr>
</table>
</body>
</html>
