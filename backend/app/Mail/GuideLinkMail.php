<?php

namespace App\Mail;

use App\Mail\Concerns\CanBeUnsubscribed;
use App\Models\GuideDownload;
use App\Models\Lead;
use App\Support\Cms\ContactDetails;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class GuideLinkMail extends Mailable implements ShouldQueue
{
    use CanBeUnsubscribed, Queueable, SerializesModels;

    public function __construct(public Lead $lead, public GuideDownload $download, public string $url)
    {
        $this->locale($download->locale ?: $lead->locale ?: 'fr');
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: __('afd.mail.guide_subject', [], $this->locale));
    }

    public function content(): Content
    {
        return new Content(view: 'mail.guide-link', with: [
            'l' => $this->locale,
            'unsubscribe' => $this->unsubscribeUrl(),
            'rtl' => $this->locale === 'ar',
            'name' => $this->lead->full_name,
            'url' => $this->url,
            'contact' => ContactDetails::for($this->locale),
            'expires' => $this->download->expires_at,
        ]);
    }
}
