<?php

namespace App\Models\Concerns;

/**
 * Shared totals logic for quotations and invoices.
 * line_total (HT) = quantity × unit_price × (1 − discount%) ; tax per line at its own rate.
 */
trait HasLineItems
{
    public function recalculateTotals(): static
    {
        $this->loadMissing('items');
        $gross = 0.0;
        $discount = 0.0;
        $tax = 0.0;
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
            $tax += round($lineNet * ((float) $item->tax_rate / 100), 2);
        }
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
        foreach ($this->items as $item) {
            $key = number_format((float) $item->tax_rate, 2, '.', '');
            $rates[$key] ??= ['rate' => (float) $item->tax_rate, 'base' => 0.0, 'tax' => 0.0];
            $rates[$key]['base'] += (float) $item->line_total;
            $rates[$key]['tax'] += round((float) $item->line_total * ((float) $item->tax_rate / 100), 2);
        }
        ksort($rates);

        return array_values($rates);
    }
}
