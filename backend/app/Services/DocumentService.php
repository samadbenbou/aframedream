<?php

namespace App\Services;

use App\Models\Invoice;
use App\Models\Quotation;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/** Persistence rules for quotations and invoices (header + line items + server-side totals). */
class DocumentService
{
    public function __construct(private CouponService $coupons) {}

    public const EDITABLE_QUOTATION = ['draft', 'sent'];

    public function saveQuotation(?Quotation $quotation, array $data, User $user): Quotation
    {
        return DB::transaction(function () use ($quotation, $data, $user) {
            $quotation ??= new Quotation(['status' => 'draft', 'created_by' => $user->id]);
            $issue = Carbon::parse($data['issue_date']);
            $quotation->fill([
                'client_id' => $data['client_id'],
                'lead_id' => $data['lead_id'] ?? null,
                'client_project_id' => $data['client_project_id'] ?? null,
                'locale' => $data['locale'],
                'currency' => $data['currency'],
                'issue_date' => $issue,
                'valid_until' => isset($data['valid_until']) && $data['valid_until']
                    ? Carbon::parse($data['valid_until'])
                    : $issue->copy()->addDays((int) Setting::get('documents.quote_validity_days', 30)),
                'subject' => $data['subject'] ?? null,
                'notes' => $data['notes'] ?? null,
                'terms' => $data['terms'] ?? null,
            ]);
            if (array_key_exists('coupon_code', $data)) {
                $this->coupons->apply($quotation, $data['coupon_code'], $user);
            }
            $quotation->save();
            $this->replaceItems($quotation, $data['items']);
            $quotation->recalculateTotals()->save();

            return $quotation->fresh(['items', 'client', 'clientProject', 'creator', 'invoices']);
        });
    }

    public function saveInvoice(?Invoice $invoice, array $data, User $user): Invoice
    {
        return DB::transaction(function () use ($invoice, $data, $user) {
            $invoice ??= new Invoice(['status' => 'draft', 'created_by' => $user->id]);
            $issue = Carbon::parse($data['issue_date']);
            $invoice->fill([
                'client_id' => $data['client_id'],
                'client_project_id' => $data['client_project_id'] ?? null,
                'locale' => $data['locale'],
                'currency' => $data['currency'],
                'issue_date' => $issue,
                'due_date' => isset($data['due_date']) && $data['due_date']
                    ? Carbon::parse($data['due_date'])
                    : $issue->copy()->addDays((int) Setting::get('documents.payment_terms_days', 30)),
                'subject' => $data['subject'] ?? null,
                'notes' => $data['notes'] ?? null,
                'terms' => $data['terms'] ?? null,
            ]);
            if (array_key_exists('coupon_code', $data)) {
                $this->coupons->apply($invoice, $data['coupon_code'], $user);
            }
            $invoice->save();
            $this->replaceItems($invoice, $data['items']);
            $invoice->recalculateTotals()->save();

            return $invoice->fresh(['items', 'client', 'clientProject', 'creator', 'payments.recorder', 'quotation']);
        });
    }

    public function replaceItems(Quotation|Invoice $doc, array $items): void
    {
        $doc->items()->delete();
        foreach (array_values($items) as $i => $item) {
            $qty = round((float) $item['quantity'], 3);
            $price = round((float) $item['unit_price'], 2);
            $discount = round((float) ($item['discount_percent'] ?? 0), 2);
            $gross = round($qty * $price, 2);
            $doc->items()->create([
                'description' => Sanitizer::text($item['description'], 255) ?? '—',
                'details' => Sanitizer::text($item['details'] ?? null, 2000, true),
                'quantity' => $qty,
                'unit' => $item['unit'],
                'unit_price' => $price,
                'discount_percent' => $discount,
                'tax_rate' => round((float) $item['tax_rate'], 2),
                'line_total' => round($gross - round($gross * $discount / 100, 2), 2),
                'sort_order' => $i,
            ]);
        }
        $doc->unsetRelation('items');
    }

    /** Create a draft invoice from a quotation and mark the quotation as converted. */
    public function convertToInvoice(Quotation $quotation, User $user): Invoice
    {
        return DB::transaction(function () use ($quotation, $user) {
            $quotation->loadMissing('items');
            $invoice = Invoice::create([
                'client_id' => $quotation->client_id,
                'quotation_id' => $quotation->id,
                'client_project_id' => $quotation->client_project_id,
                'locale' => $quotation->locale,
                'currency' => $quotation->currency,
                'status' => 'draft',
                'issue_date' => now()->toDateString(),
                'due_date' => now()->addDays((int) Setting::get('documents.payment_terms_days', 30))->toDateString(),
                'subject' => $quotation->subject,
                'notes' => $quotation->notes,
                'created_by' => $user->id,
            ]);
            $invoice->forceFill($quotation->only(['coupon_id', 'coupon_code', 'coupon_type', 'coupon_value']));
            $this->replaceItems($invoice, $quotation->items->map(fn ($i) => $i->only([
                'description', 'details', 'quantity', 'unit', 'unit_price', 'discount_percent', 'tax_rate',
            ]))->all());
            $invoice->recalculateTotals()->save();
            $quotation->forceFill(['status' => 'converted', 'accepted_at' => $quotation->accepted_at ?? now()])->save();

            return $invoice->fresh(['items', 'client', 'clientProject', 'creator', 'payments', 'quotation']);
        });
    }

    public function duplicateQuotation(Quotation $quotation, User $user): Quotation
    {
        $quotation->loadMissing('items');

        return $this->saveQuotation(null, [
            'client_id' => $quotation->client_id,
            'lead_id' => $quotation->lead_id,
            'client_project_id' => $quotation->client_project_id,
            'locale' => $quotation->locale,
            'currency' => $quotation->currency,
            'issue_date' => now()->toDateString(),
            'subject' => $quotation->subject,
            'notes' => $quotation->notes,
            'terms' => $quotation->terms,
            'items' => $quotation->items->map(fn ($i) => $i->only(['description', 'details', 'quantity', 'unit', 'unit_price', 'discount_percent', 'tax_rate']))->all(),
        ], $user);
    }

    public function issueInvoice(Invoice $invoice): Invoice
    {
        return DB::transaction(function () use ($invoice) {
            $invoice = Invoice::query()->lockForUpdate()->findOrFail($invoice->id);
            $invoice->assignNumber();
            $invoice->status = 'issued';
            $invoice->issued_at = now();
            $invoice->refreshPaymentStatus()->save();

            return $invoice;
        });
    }
}
