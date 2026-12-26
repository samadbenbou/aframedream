<!DOCTYPE html>
<html lang="{{ $l }}" dir="{{ $rtl ? 'rtl' : 'ltr' }}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>{{ __('afd.unsubscribe.title', [], $l) }} — A-FRAME DREAM</title>
<style>
    body { margin: 0; padding: 32px 16px; background: #F7F5F0; color: #302E2A; font: 16px/1.65 Montserrat, "Segoe UI", Tahoma, Arial, sans-serif; }
    main { max-width: 520px; margin: 0 auto; padding: 32px 28px; background: #FFFFFF; border: 1px solid #E4DED3; }
    img { width: 160px; height: auto; }
    h1 { margin: 28px 0 12px; font-size: 24px; line-height: 1.3; }
    button { margin-top: 12px; padding: 14px 28px; border: 0; background: #716B63; color: #F7F5F0; font: inherit; cursor: pointer; }
    a { color: #716B63; }
</style>
</head>
<body>
<main>
    <a href="{{ $contact['website_url'] }}"><img src="{{ \App\Services\Pdf\Brand::logoDataUri()['src'] }}" alt="A-FRAME DREAM"></a>
    <h1>{{ __('afd.unsubscribe.'.($unsubscribed ? 'done_title' : 'title'), [], $l) }}</h1>
    <p>{{ __('afd.unsubscribe.'.($unsubscribed ? 'done' : 'ask'), [], $l) }}<br><b><bdi>{{ $email }}</bdi></b></p>
    <form method="post">
        <input type="hidden" name="action" value="{{ $unsubscribed ? 'subscribe' : 'unsubscribe' }}">
        <button type="submit">{{ __('afd.unsubscribe.'.($unsubscribed ? 'again' : 'button'), [], $l) }}</button>
    </form>
</main>
</body>
</html>
