<?php

namespace App\Mail;

use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/** Invitation or password reset. Encrypted in the queue because the link gives access to the account. */
class StaffAccessMail extends Mailable implements ShouldBeEncrypted, ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(public User $user, public string $url, public bool $invitation, public CarbonInterface $expires)
    {
        $this->locale($user->locale ?: 'fr');
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: __($this->key('subject'), [], $this->locale));
    }

    public function content(): Content
    {
        return new Content(view: 'mail.staff-access', with: [
            'l' => $this->locale,
            'rtl' => $this->locale === 'ar',
            'name' => $this->user->name,
            'body' => __($this->key('body'), [], $this->locale),
            'button' => __($this->key('button'), [], $this->locale),
            'ignore' => __($this->key('ignore'), [], $this->locale),
        ]);
    }

    private function key(string $part): string
    {
        return 'afd.mail.'.($this->invitation ? 'invitation' : 'reset').'_'.$part;
    }
}
