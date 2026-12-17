<?php

namespace App\Notifications;

use App\Models\Lead;
use App\Models\User;
use App\Notifications\Channels\SafeBroadcastChannel;
use App\Services\OptionLabels;
use App\Services\Realtime;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\AnonymousNotifiable;
use Illuminate\Notifications\Messages\BroadcastMessage;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class NewLeadNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(public Lead $lead) {}

    public function via(object $notifiable): array
    {
        if ($notifiable instanceof AnonymousNotifiable) {
            return ['mail'];
        }
        $channels = ['database', 'mail'];
        if (Realtime::enabled()) {
            $channels[] = SafeBroadcastChannel::class;
        }

        return $channels;
    }

    private function localeFor(object $notifiable): string
    {
        return $notifiable instanceof User ? ($notifiable->locale ?: 'fr') : 'fr';
    }

    public function toMail(object $notifiable): MailMessage
    {
        $l = $this->localeFor($notifiable);
        $lead = $this->lead->loadMissing('service');
        $source = __('afd.sources.'.$lead->source, [], $l);
        $url = rtrim((string) config('site.frontend_url'), '/').'/admin/leads/'.$lead->id;

        $mail = (new MailMessage)
            ->subject(__('afd.mail.new_lead_subject', ['source' => $source, 'name' => $lead->full_name, 'reference' => $lead->reference], $l))
            ->greeting(__('afd.mail.greeting_generic', [], $l))
            ->line(__('afd.mail.new_lead_intro', [], $l))
            ->line($lead->reference.' · '.$source.' · '.__('afd.lead_types.'.$lead->type, [], $l))
            ->line($lead->full_name.' — '.$lead->email.($lead->phone ? ' — '.$lead->phone : ''));
        if ($lead->country) {
            $mail->line('Country: '.$lead->country.' · Language: '.strtoupper($lead->locale));
        }
        if ($lead->service) {
            $mail->line('Service: '.$lead->service->tr('title', $l, true));
        }
        if ($lead->budget_range) {
            $mail->line('Budget: '.OptionLabels::label($lead->budget_range, $l));
        }
        if ($lead->message) {
            $mail->line('“'.mb_strimwidth($lead->message, 0, 800, '…').'”');
        }

        return $mail->action(__('afd.mail.view_in_dashboard', [], $l), $url)
            ->salutation(__('afd.mail.regards', [], $l)."\n".__('afd.mail.team', [], $l));
    }

    public function toArray(object $notifiable): array
    {
        $l = $this->localeFor($notifiable);
        $key = $this->lead->type === 'investor' ? 'afd.notifications.new_investor_lead' : 'afd.notifications.new_lead';

        return [
            'kind' => 'lead',
            'title' => __($key, ['name' => $this->lead->full_name], $l),
            'body' => __('afd.sources.'.$this->lead->source, [], $l).' · '.$this->lead->reference,
            'url' => '/admin/leads/'.$this->lead->id,
            'lead_id' => $this->lead->id,
        ];
    }

    public function toBroadcast(object $notifiable): BroadcastMessage
    {
        return new BroadcastMessage($this->toArray($notifiable));
    }
}
