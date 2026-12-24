<?php

namespace App\Services;

use App\Models\Client;
use App\Models\Ticket;
use App\Models\TicketMessage;
use App\Models\User;
use App\Notifications\TicketNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

class TicketService
{
    /** A request sent from the website. The client record is only a guess from the e-mail address: nothing of it is shown to the sender. */
    public function fromWebsite(array $input, string $locale): Ticket
    {
        $email = Sanitizer::email($input['email']);
        $ticket = DB::transaction(function () use ($input, $email, $locale) {
            $ticket = Ticket::create([
                'source' => 'website', 'subject' => Sanitizer::text($input['subject'], 190), 'category' => $input['category'],
                'name' => Sanitizer::text($input['full_name'], 120), 'email' => $email, 'phone' => Sanitizer::phone($input['phone'] ?? null), 'locale' => $locale,
                'client_id' => Client::query()->where('email', $email)->value('id'),
                'consent_at' => now(), 'privacy_version' => Sanitizer::text($input['privacy_version'], 20),
            ]);
            $ticket->messages()->create(['from_client' => true, 'body' => Sanitizer::text($input['message'], 5000, true)]);

            return $ticket;
        });
        Notification::send(StaffDirectory::withAbility('tickets.manage'), new TicketNotification('ticket_new', $ticket));

        return $ticket;
    }

    /** The client writes on their page: the ticket needs an answer again. */
    public function clientReply(Ticket $ticket, string $body): TicketMessage
    {
        $message = $ticket->messages()->create(['from_client' => true, 'body' => $body]);
        $ticket->forceFill(['last_message_at' => now(), 'status' => $ticket->status === 'in_progress' ? 'in_progress' : 'open'])->save();
        $to = $ticket->assignee?->is_active ? $ticket->assignee : StaffDirectory::withAbility('tickets.manage');
        Notification::send($to, new TicketNotification('ticket_reply', $ticket));

        return $message;
    }

    public function staffReply(Ticket $ticket, User $user, string $body, bool $internal): TicketMessage
    {
        $message = $ticket->messages()->create(['user_id' => $user->id, 'is_internal' => $internal, 'body' => $body]);
        if (! $internal) {
            $ticket->forceFill(['last_message_at' => now(), 'status' => 'waiting', 'assigned_to' => $ticket->assigned_to ?? $user->id])->save();
        }

        return $message;
    }

    public function assigned(Ticket $ticket, User $actor): void
    {
        $to = $ticket->assignee;
        if ($to?->is_active && $to->id !== $actor->id) {
            $to->notify(new TicketNotification('ticket_assigned', $ticket));
        }
    }
}
