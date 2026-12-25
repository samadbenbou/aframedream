<?php

namespace App\Services;

use App\Models\Coupon;
use App\Models\Invoice;
use App\Models\Quotation;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Validation\ValidationException;

class CouponService
{
    /** Put a code on a document, keep the one it has, or take it off when $code is empty. */
    public function apply(Quotation|Invoice $doc, ?string $code, User $user): void
    {
        $code = Coupon::normalize($code);
        if ($code === '') {
            $doc->forceFill(['coupon_id' => null, 'coupon_code' => null, 'coupon_type' => null, 'coupon_value' => null]);

            return;
        }
        $kept = $doc->coupon_code === $code && ! $doc->isDirty('currency') && ! $doc->isDirty('client_id');
        if ($kept) {
            return;
        }
        $coupon = $this->find($code, (int) $doc->client_id, $doc->currency, $doc->issue_date->toDateString(), $user->locale ?: 'fr', true);
        $doc->forceFill(['coupon_id' => $coupon->id, 'coupon_code' => $coupon->code, 'coupon_type' => $coupon->type, 'coupon_value' => $coupon->value]);
    }

    /** The coupon behind this code, or an error on the `coupon_code` field that says why it cannot be used. */
    public function find(string $code, ?int $clientId, string $currency, string $date, string $locale, bool $lock = false): Coupon
    {
        $coupon = Coupon::query()->where('code', Coupon::normalize($code))->when($lock, fn ($q) => $q->lockForUpdate())->first();
        $problem = match (true) {
            ! $coupon, ! $coupon->is_active => 'unknown',
            $coupon->starts_on && $date < $coupon->starts_on->toDateString() => 'not_started',
            $coupon->ends_on && $date > $coupon->ends_on->toDateString() => 'ended',
            $coupon->client_id && $coupon->client_id !== $clientId => 'other_client',
            $coupon->type === 'amount' && $coupon->currency !== $currency => 'currency',
            $coupon->max_uses !== null && $coupon->quotations()->count() + $coupon->invoices()->count() >= $coupon->max_uses => 'used_up',
            default => null,
        };
        if ($problem) {
            throw ValidationException::withMessages(['coupon_code' => __('afd.coupons.'.$problem, [
                'date' => ($d = $problem === 'ended' ? $coupon->ends_on : ($problem === 'not_started' ? $coupon->starts_on : null)) ? Carbon::parse($d)->format('d/m/Y') : '',
                'currency' => $coupon?->currency ?? '',
            ], $locale)]);
        }

        return $coupon;
    }

    /**
     * Share a discount between lines in proportion to their amounts, so that VAT is right at each rate.
     *
     * @param  array<float>  $nets
     * @return array<float>
     */
    public static function shares(array $nets, float $amount): array
    {
        $total = array_sum($nets);
        $sum = $given = 0.0;
        $out = [];
        foreach ($nets as $net) {
            $sum += $net;
            $upTo = $total > 0 ? round($amount * $sum / $total, 2) : 0.0;
            $out[] = round($upTo - $given, 2);
            $given = $upTo;
        }

        return $out;
    }
}
