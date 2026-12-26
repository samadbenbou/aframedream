<?php

namespace App\Services;

use App\Models\Client;
use App\Models\Coupon;
use App\Models\Lead;
use App\Models\User;
use App\Notifications\NewLeadNotification;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Throwable;

/**
 * Creates CRM leads from public forms (contact, quote, meeting, investment contact, guide download, chat).
 * - sanitises every field, stores the IP only as a salted hash
 * - investment sources become `investor` leads
 * - a repeat submission (same e-mail + source inside the duplicate window) updates the existing lead
 * - notifies staff (database + broadcast + mail) and the configured notification inboxes
 */
class LeadIntakeService
{
    public function __construct(private ReferralService $referrals) {}

    public const INVESTOR_SOURCES = ['investment_guide', 'investment_contact'];

    /**
     * @return array{0: Lead, 1: bool} [lead, wasCreated]
     */
    public function capture(array $input, Request $request, ?int $duplicateWindowMinutes = null, bool $notify = true): array
    {
        $source = $input['source'];
        $data = $this->normalize($input, $request);
        $window = $duplicateWindowMinutes ?? (int) config('site.leads.duplicate_window_minutes', 10);

        [$lead, $created] = DB::transaction(function () use ($data, $source, $window, $input) {
            $existing = Lead::query()
                ->where('email', $data['email'])
                ->where('source', $source)
                ->where('created_at', '>=', now()->subMinutes($window))
                ->latest('id')
                ->lockForUpdate()
                ->first();

            if ($existing) {
                $updates = array_filter($data, fn ($v) => $v !== null && $v !== '' && $v !== []);
                unset($updates['source'], $updates['type'], $updates['status']);
                $meta = $existing->meta ?? [];
                $meta['repeat_submissions'] = ($meta['repeat_submissions'] ?? 0) + 1;
                $updates['meta'] = $meta;
                $existing->fill($updates)->save();
                $existing->activities()->create([
                    'type' => 'system',
                    'body' => 'Repeat submission received ('.$source.').',
                    'data' => ['source' => $source, 'page_url' => $data['page_url'] ?? null],
                    'occurred_at' => now(),
                ]);

                return [$existing, false];
            }

            $client = Client::query()->where('email', $data['email'])->first();
            $code = mb_substr(Coupon::normalize(Sanitizer::text($input['code'] ?? null, 60)), 0, 40);
            $lead = Lead::create($data + ['client_id' => $client?->id, 'meta' => $code === '' ? null : ['code' => $code]]);
            $this->referrals->link($lead, $code);
            $lead->activities()->create([
                'type' => 'system',
                'body' => 'Lead created from website ('.$source.').',
                'data' => ['source' => $source, 'page_url' => $data['page_url'] ?? null],
                'occurred_at' => now(),
            ]);

            return [$lead, true];
        });

        if ($created && $notify) {
            $this->notifyStaff($lead);
        }

        return [$lead, $created];
    }

    public function normalize(array $input, Request $request): array
    {
        $source = $input['source'];
        $meeting = $input['preferred_meeting_at'] ?? null;

        return [
            'source' => $source,
            'type' => in_array($source, self::INVESTOR_SOURCES, true) || ($input['topic'] ?? null) === 'investment' ? 'investor' : 'client',
            'status' => 'new',
            'full_name' => Sanitizer::text($input['full_name'] ?? null, 255) ?? '—',
            'email' => Sanitizer::email($input['email'] ?? null),
            'phone' => Sanitizer::phone($input['phone'] ?? null),
            'country' => Sanitizer::country($input['country'] ?? null),
            'city' => Sanitizer::text($input['city'] ?? null, 120),
            'locale' => $input['locale'] ?? $request->attributes->get('locale', 'fr'),
            'service_id' => $input['service_id'] ?? null,
            'project_location' => Sanitizer::text($input['project_location'] ?? null, 255),
            'budget_range' => Sanitizer::text($input['budget_range'] ?? null, 40),
            'investment_interest' => Sanitizer::text($input['investment_interest'] ?? null, 60),
            'message' => Sanitizer::text($input['message'] ?? null, 5000, true),
            'preferred_meeting_at' => $meeting ? Carbon::parse($meeting) : null,
            'consent_at' => now(),
            'privacy_version' => Sanitizer::text($input['privacy_version'] ?? null, 20),
            'ip_hash' => Sanitizer::ipHash($request->ip()),
            'user_agent' => Sanitizer::text($request->userAgent(), 255),
            'page_url' => Sanitizer::url($input['page_url'] ?? null),
            'utm' => Sanitizer::utm($input['utm'] ?? null),
        ];
    }

    /** @param ?int $except someone who already heard about this person another way */
    public function notifyStaff(Lead $lead, ?int $except = null): void
    {
        try {
            $staff = StaffDirectory::withAbility('crm.view', leadOptIn: true);
            Notification::send($staff->reject(fn (User $u) => $u->id === $except), new NewLeadNotification($lead));
            $staffEmails = $staff->pluck('email')->map(fn ($e) => mb_strtolower($e))->all();
            $extra = array_values(array_diff(array_map('mb_strtolower', config('site.leads.notify_emails', [])), $staffEmails));
            foreach ($extra as $address) {
                Notification::route('mail', $address)->notify(new NewLeadNotification($lead));
            }
        } catch (Throwable $e) {
            report($e); // the lead is saved; a mail/broadcast failure must not fail the visitor's request
        }
    }
}
