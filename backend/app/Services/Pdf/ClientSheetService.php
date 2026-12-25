<?php

namespace App\Services\Pdf;

use App\Models\Client;
use App\Models\User;
use Mpdf\QrCode\Output\Png;
use Mpdf\QrCode\QrCode;

/** One page about a client, to print or carry to the site. Amounts only appear for readers allowed to see them. */
class ClientSheetService
{
    public function __construct(private DocumentPdfService $documents) {}

    public function render(Client $client, User $reader): string
    {
        $l = $reader->locale ?: 'fr';
        $rtl = $l === 'ar';
        $url = rtrim((string) config('site.frontend_url'), '/').'/admin/clients/'.$client->id;
        $invoices = $reader->hasAbility('invoices.view') ? $client->invoices()->whereNotIn('status', ['draft', 'cancelled'])->latest('issue_date')->get() : null;
        $mpdf = MpdfFactory::make($l);
        $mpdf->SetTitle($client->reference.' '.$client->display_name);
        $mpdf->WriteHTML(view('pdf.client-sheet', [
            'client' => $client, 'l' => $l, 'rtl' => $rtl, 'start' => $rtl ? 'right' : 'left', 'end' => $rtl ? 'left' : 'right', 'forPdf' => true,
            'company' => $this->documents->company($l), 'logo' => Brand::logoForPdf(), 'arabicFont' => MpdfFactory::arabicFont(),
            'projects' => $client->projects()->latest()->get(), 'invoices' => $invoices,
            'quotations' => $reader->hasAbility('quotes.view') ? $client->quotations()->latest('issue_date')->get() : null,
            'balances' => $invoices?->groupBy('currency')->map(fn ($g) => ['invoiced' => $g->sum('total'), 'paid' => $g->sum('amount_paid')]),
            'qr' => 'data:image/png;base64,'.base64_encode((new Png)->output(new QrCode($url), 300)),
            't' => fn (string $k) => __('afd.'.$k, [], $l),
            'money' => fn ($v, $c) => DocumentPdfService::money($v, $c, $l), 'date' => fn ($d) => DocumentPdfService::date($d, $l),
        ])->render());

        return $mpdf->Output('', 'S');
    }
}
