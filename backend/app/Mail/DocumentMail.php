<?php

namespace App\Mail;

use App\Mail\Concerns\CanBeUnsubscribed;
use App\Models\Invoice;
use App\Models\Quotation;
use App\Services\Pdf\DocumentPdfService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** Sends a quotation or invoice with its A4 PDF attached (rendered at send time). */
class DocumentMail extends Mailable implements ShouldQueue
{
    use CanBeUnsubscribed, Queueable, SerializesModels;

    public function __construct(public Quotation|Invoice $document, public ?string $customMessage = null)
    {
        $this->locale($document->locale ?: 'fr');
    }

    private function kind(): string
    {
        return $this->document instanceof Quotation ? 'quotation' : 'invoice';
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: __('afd.mail.'.$this->kind().'_subject', ['number' => $this->document->number], $this->locale));
    }

    public function content(): Content
    {
        return new Content(view: 'mail.document', with: [
            'l' => $this->locale,
            'unsubscribe' => $this->unsubscribeUrl(),
            'rtl' => $this->locale === 'ar',
            'body' => __('afd.mail.'.$this->kind().'_body', ['number' => $this->document->number], $this->locale),
            'customMessage' => $this->customMessage,
            'name' => $this->document->client?->name,
        ]);
    }

    public function attachments(): array
    {
        $pdf = app(DocumentPdfService::class);

        return [Attachment::fromData(fn () => $pdf->render($this->document), $pdf->filename($this->document))->withMime('application/pdf')];
    }
}
