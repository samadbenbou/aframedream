<?php

namespace App\Mail;

use App\Models\Appointment;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** Tells the person who receives the visitor. Answering the e-mail writes to the visitor. */
class HostAppointmentMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(public Appointment $appointment, public string $key, public User $host)
    {
        $this->locale($host->locale ?: 'fr');
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            replyTo: [new Address($this->appointment->email, $this->appointment->full_name)],
            subject: __('afd.planning.visitor_'.$this->key, ['title' => $this->appointment->full_name], $this->locale).' · '.$this->appointment->when($this->locale),
        );
    }

    public function content(): Content
    {
        return new Content(view: 'mail.host-appointment', with: [
            'l' => $this->locale,
            'rtl' => $this->locale === 'ar',
            'title' => __('afd.planning.visitor_'.$this->key, ['title' => $this->appointment->full_name], $this->locale),
            'a' => $this->appointment,
            'ended' => in_array($this->key, ['cancelled', 'reassigned'], true),
            'url' => rtrim((string) config('site.frontend_url'), '/').'/admin/appointments',
        ]);
    }

    /** @return array<Attachment> */
    public function attachments(): array
    {
        return in_array($this->key, ['cancelled', 'reassigned'], true) ? [] : [
            Attachment::fromData(fn () => $this->appointment->toIcs($this->appointment->full_name), $this->appointment->reference.'.ics')->withMime('text/calendar; charset=utf-8'),
        ];
    }
}
