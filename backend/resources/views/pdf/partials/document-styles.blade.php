{{-- Shared A4 document styles (compatible with mPDF and browsers). --}}
body { font-family: {!! $rtl ? ($forPdf ? $arabicFont : "'Madani Arabic', Tahoma, 'Segoe UI', sans-serif") : ($forPdf ? \App\Services\Pdf\MpdfFactory::latinFont() : "'Madani Arabic', Montserrat, 'Helvetica Neue', Arial, sans-serif") !!}; font-size: 9pt; color: #302E2A; line-height: 1.45; }
table { border-collapse: collapse; width: 100%; }
td, th { vertical-align: top; }
.muted { color: #716B63; }
.small { font-size: 7.5pt; }
.eyebrow { font-size: 7pt; letter-spacing: {{ $rtl ? '0' : '1.6pt' }}; text-transform: {{ $rtl ? 'none' : 'uppercase' }}; color: #716B63; }
.doc-title { font-size: 22pt; color: #302E2A; font-weight: bold; letter-spacing: {{ $rtl ? '0' : '1pt' }}; }
.doc-number { font-size: 11pt; color: #716B63; }
.box { background-color: #F7F5F0; border: 0.3mm solid #D8CDBA; padding: 3.5mm 4mm; }
.meta td { padding: 1.2mm 0; }
.meta .k { color: #716B63; width: 34%; }
.items th { background-color: #302E2A; color: #F7F5F0; font-weight: bold; font-size: 7.5pt; padding: 2.4mm 2mm; text-align: {{ $start }}; }
.items td { padding: 2.4mm 2mm; border-bottom: 0.2mm solid #D8CDBA; }
.items tr.alt td { background-color: #F7F5F0; }
.items .num { text-align: {{ $end }}; white-space: nowrap; }
.items .details { color: #716B63; font-size: 7.5pt; }
.totals td { padding: 1.6mm 2.5mm; }
.totals .k { color: #716B63; }
.totals .v { text-align: {{ $end }}; white-space: nowrap; }
.totals .grand td { background-color: #716B63; color: #F7F5F0; font-weight: bold; font-size: 10.5pt; padding: 2.6mm 2.5mm; }
.totals .balance td { background-color: #D8CDBA; font-weight: bold; }
.section-title { font-size: 7.5pt; letter-spacing: {{ $rtl ? '0' : '1.4pt' }}; text-transform: {{ $rtl ? 'none' : 'uppercase' }}; color: #716B63; border-bottom: 0.3mm solid #B0AE8F; padding-bottom: 1mm; margin: 5mm 0 2mm; }
.vat th { font-size: 7pt; color: #716B63; text-align: {{ $start }}; border-bottom: 0.2mm solid #D8CDBA; padding: 1mm 1.5mm; font-weight: normal; }
.vat td { font-size: 7.5pt; padding: 1mm 1.5mm; }
.sign td { height: 26mm; border: 0.3mm solid #D8CDBA; padding: 3mm; font-size: 7.5pt; color: #716B63; }
.footer-legal { font-size: 6.6pt; color: #716B63; text-align: center; border-top: 0.3mm solid #B0AE8F; padding-top: 1.5mm; }
.header-line { border-bottom: 0.3mm solid #B0AE8F; padding-bottom: 2mm; }
.ltr { direction: ltr; unicode-bidi: embed; }
