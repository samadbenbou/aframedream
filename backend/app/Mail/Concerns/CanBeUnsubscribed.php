<?php

namespace App\Mail\Concerns;

use App\Models\EmailPreference;
use Illuminate\Mail\Mailables\Headers;

/** For e-mails to clients and visitors: a link in the footer, and the "Unsubscribe" button of Gmail and others (RFC 8058). */
trait CanBeUnsubscribed
{
    public function headers(): Headers
    {
        $url = $this->unsubscribeUrl();

        return new Headers(text: $url ? ['List-Unsubscribe' => '<'.$url.'>', 'List-Unsubscribe-Post' => 'List-Unsubscribe=One-Click'] : []);
    }

    protected function unsubscribeUrl(): ?string
    {
        $email = $this->to[0]['address'] ?? null;

        return $email ? EmailPreference::linkFor($email, $this->locale ?: 'fr') : null;
    }
}
