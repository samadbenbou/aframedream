<?php

namespace App\Services;

use App\Models\Client;
use App\Models\Coupon;
use App\Models\Expense;
use App\Models\Lead;
use App\Models\Referral;
use App\Models\Setting;
use App\Models\User;
use App\Notifications\StaffNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;

class ReferralService
{
    /** The client's own code, made the first time it is asked for. */
    public function code(Client $client): string
    {
        while (! $client->referral_code) {
            $code = (Str::upper(Str::limit(Str::slug(Str::ascii(Str::before($client->display_name, ' ')), ''), 10, '')) ?: 'AMI').'-'.Str::upper(Str::password(4, true, true, false));
            if (! Client::withTrashed()->where('referral_code', $code)->exists() && ! Coupon::query()->where('code', $code)->exists()) {
                $client->forceFill(['referral_code' => $code])->save();
            }
        }

        return $client->referral_code;
    }

    /** Link a new request to the client whose code it carries. Nobody can recommend themselves. */
    public function link(Lead $lead, ?string $code): ?Referral
    {
        $code = Coupon::normalize($code);
        $client = $code === '' ? null : Client::query()->where('referral_code', $code)->first();
        if (! $client || $client->id === $lead->client_id || ($client->email && $client->email === $lead->email)) {
            return null;
        }

        return Referral::firstOrCreate(['lead_id' => $lead->id], ['client_id' => $client->id, 'status' => $lead->status === 'won' ? 'earned' : 'pending'] + $this->reward());
    }

    /** What a code typed by a visitor stands for, for the staff who read the request. */
    public static function describe(?string $code): ?array
    {
        if (blank($code)) {
            return null;
        }
        $code = Coupon::normalize($code);
        $coupon = Coupon::query()->where('code', $code)->first();
        $client = $coupon ? null : Client::query()->where('referral_code', $code)->first();

        return ['code' => $code, 'kind' => $coupon ? 'coupon' : ($client ? 'referral' : 'unknown'), 'client' => $client ? ['id' => $client->id, 'display_name' => $client->display_name] : null];
    }

    /** Called when the status of a request changes. A reward already paid is never touched. */
    public function follow(Lead $lead): void
    {
        $referral = Referral::query()->where('lead_id', $lead->id)->whereIn('status', ['pending', 'earned'])->first();
        $status = $lead->status === 'won' ? 'earned' : 'pending';
        if (! $referral || $referral->status === $status) {
            return;
        }
        $referral->update(['status' => $status]);
        if ($status === 'earned') {
            Notification::send(StaffDirectory::withAbility('crm.manage'), new StaffNotification('referral', 'referrals.earned', ['name' => $referral->client->display_name], $lead->full_name, '/admin/referrals?status=earned'));
        }
    }

    public function pay(Referral $referral, array $data, User $user): Referral
    {
        return DB::transaction(function () use ($referral, $data, $user) {
            $r = Referral::query()->lockForUpdate()->findOrFail($referral->id);
            abort_unless($r->status === 'earned', 409, __('afd.referrals.not_owed', [], $user->locale ?: 'fr'));
            $r->fill(['status' => 'paid', 'reward' => $data['reward'], 'currency' => $data['currency'], 'paid_on' => $data['paid_on'], 'paid_method' => $data['method']]);
            if (($data['add_expense'] ?? false) && $user->hasAbility('expenses.manage')) {
                $r->expense_id = Expense::create([
                    'spent_on' => $data['paid_on'], 'category' => 'marketing', 'label' => __('afd.referrals.expense', ['name' => $r->client->display_name], $user->locale ?: 'fr'),
                    'merchant' => $r->client->display_name, 'currency' => $data['currency'], 'total' => $data['reward'], 'tax_total' => 0, 'method' => $data['method'], 'status' => 'approved', 'created_by' => $user->id,
                ])->id;
            }
            $r->save();

            return $r;
        });
    }

    private function reward(): array
    {
        return ['reward' => Setting::get('referrals.reward') ?: null, 'currency' => (string) Setting::get('documents.currency', 'MAD')];
    }
}
