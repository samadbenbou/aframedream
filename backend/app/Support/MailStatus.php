<?php

namespace App\Support;

final class MailStatus
{
    /** False while no mail server is configured: messages would only be written to the log. */
    public static function canSend(): bool
    {
        $mailer = config('mail.default');

        return $mailer !== 'log' && ! ($mailer === 'smtp' && ! config('mail.mailers.smtp.host'));
    }
}
