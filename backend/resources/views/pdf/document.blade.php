<html lang="{{ $l }}" dir="{{ $rtl ? 'rtl' : 'ltr' }}">
<head>
    <meta charset="utf-8">
    <style>
        @include('pdf.partials.document-styles')
    </style>
</head>
<body>
<htmlpageheader name="docHeader">
    @include('pdf.partials.document-header')
</htmlpageheader>
<htmlpagefooter name="docFooter">
    @include('pdf.partials.document-footer')
</htmlpagefooter>
<sethtmlpageheader name="docHeader" value="on" show-this-page="1" />
<sethtmlpagefooter name="docFooter" value="on" />

@include('pdf.partials.document-body')
</body>
</html>
