<?php

namespace App\Services;

use App\Mail\AppointmentMail;
use App\Mail\HostAppointmentMail;
use App\Models\Appointment;
use App\Models\EmailPreference;
use App\Models\User;
use App\Support\MailStatus;
use Illuminate\Mail\Mailable;
use Illuminate\Support\Facades\Mail;
use Throwable;

/** E-mails about an appointment. $key is booked, moved or cancelled. A mail that fails never undoes the appointment. */
class AppointmentMailer
{
    public function visitor(Appointment $appointment, string $key): bool
    {
        return ! EmailPreference::refuses($appointment->email)
            && $this->send($appointment->email, $appointment->full_name, new AppointmentMail($appointment, $key));
    }

    public function host(Appointment $appointment, string $key, User $host): bool
    {
        return $this->send($host->email, $host->name, new HostAppointmentMail($appointment, $key, $host));
    }

    private function send(string $email, string $name, Mailable $mail): bool
    {
        if (! MailStatus::canSend()) {
            return false;
        }
        try {
            Mail::to($email, $name)->send($mail);

            return true;
        } catch (Throwable $e) {
            report($e);

            return false;
        }
    }
}
