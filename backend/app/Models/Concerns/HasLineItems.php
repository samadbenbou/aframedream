<?php

namespace App\Models\Concerns;

use App\Services\CouponService;

/**
 * Shared totals logic for quotations and invoices.
 * line_total (HT) = quantity × unit_price × (1 − discount%) ; tax per line at its own rate.
 * A coupon lowers the sum of the lines; its share of each line is taken off before VAT.
 */
trait HasLineItems
{
    public function recalculateTotals(): static
    {
        $this->loadMissing('items');
        $gross = 0.0;
        $discount = 0.0;
        foreach ($this->items as $item) {
            $lineGross = round((float) $item->quantity * (float) $item->unit_price, 2);
            $lineDiscount = round($lineGross * ((float) $item->discount_percent / 100), 2);
            $lineNet = $lineGross - $lineDiscount;
            if (abs((float) $item->line_total - $lineNet) > 0.001) {
                $item->line_total = $lineNet;
                $item->saveQuietly();
            }
            $gross += $lineGross;
            $discount += $lineDiscount;
        }
        $net = $gross - $discount;
        $value = (float) $this->coupon_value;
        $this->coupon_discount = round($this->coupon_type === 'percent' ? $net * $value / 100 : min($value, $net), 2);
        $discount += (float) $this->coupon_discount;
        $tax = array_sum(array_column($this->taxBreakdown(), 'tax'));
        $this->subtotal = round($gross, 2);
        $this->discount_total = round($discount, 2);
        $this->tax_total = round($tax, 2);
        $this->total = round($gross - $discount + $tax, 2);

        return $this;
    }

    /** VAT breakdown grouped by rate: [['rate' => 20.0, 'base' => 1000.0, 'tax' => 200.0], ...] */
    public function taxBreakdown(): array
    {
        $this->loadMissing('items');
        $rates = [];
        $shares = CouponService::shares($this->items->map(fn ($i) => (float) $i->line_total)->all(), (float) $this->coupon_discount);
        foreach ($this->items->values() as $i => $item) {
            $base = (float) $item->line_total - $shares[$i];
            $key = number_format((float) $item->tax_rate, 2, '.', '');
            $rates[$key] ??= ['rate' => (float) $item->tax_rate, 'base' => 0.0, 'tax' => 0.0];
            $rates[$key]['base'] += $base;
            $rates[$key]['tax'] += round($base * ((float) $item->tax_rate / 100), 2);
        }
        ksort($rates);

        return array_values($rates);
    }
}
