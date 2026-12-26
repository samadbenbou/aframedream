<?php

namespace App\Mail;

use App\Mail\Concerns\CanBeUnsubscribed;
use App\Models\Appointment;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** Tells the visitor that their appointment is booked, moved or cancelled, with the link of the video call. */
class AppointmentMail extends Mailable implements ShouldQueue
{
    use CanBeUnsubscribed, Queueable, SerializesModels;

    public function __construct(public Appointment $appointment, public string $key)
    {
        $this->locale($appointment->locale ?: 'fr');
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: __('afd.booking.mail.'.$this->key.'_subject', ['date' => $this->appointment->when($this->locale)], $this->locale));
    }

    public function content(): Content
    {
        return new Content(view: 'mail.appointment', with: [
            'l' => $this->locale,
            'rtl' => $this->locale === 'ar',
            'unsubscribe' => $this->unsubscribeUrl(),
            'name' => $this->appointment->full_name,
            'intro' => __('afd.booking.mail.'.$this->key, [], $this->locale),
            'a' => $this->appointment,
            'cancelled' => $this->key === 'cancelled',
        ]);
    }

    /** @return array<Attachment> */
    public function attachments(): array
    {
        return $this->key === 'cancelled' ? [] : [
            Attachment::fromData(fn () => $this->appointment->toIcs(), $this->appointment->reference.'.ics')->withMime('text/calendar; charset=utf-8'),
        ];
    }
}
