<?php

namespace App\Services;

use App\Models\Supplier;
use App\Models\SupplierInvoice;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/** Persistence rules for invoices received from suppliers and the payments made on them. */
class SupplierInvoiceService
{
    public function save(?SupplierInvoice $invoice, array $data, User $user): SupplierInvoice
    {
        return DB::transaction(function () use ($invoice, $data, $user) {
            $invoice = $invoice
                ? SupplierInvoice::query()->lockForUpdate()->findOrFail($invoice->id)
                : new SupplierInvoice(['status' => 'unpaid', 'created_by' => $user->id]);
            $issue = Carbon::parse($data['issue_date']);
            $subtotal = round((float) $data['subtotal'], 2);
            $tax = round((float) $data['tax_total'], 2);
            $total = round($subtotal + $tax, 2);
            if ($invoice->exists) {
                $paid = (float) $invoice->payments()->sum('amount');
                if ($total + 0.009 < $paid) {
                    throw ValidationException::withMessages(['subtotal' => [__('afd.messages.supplier_invoice_below_paid', ['amount' => number_format($paid, 2, '.', '')], $user->locale ?: 'fr')]]);
                }
            }
            $invoice->fill([
                'supplier_id' => $data['supplier_id'],
                'client_project_id' => $data['client_project_id'] ?? null,
                'supplier_number' => Sanitizer::text($data['supplier_number'], 60) ?? '—',
                'subject' => Sanitizer::text($data['subject'] ?? null, 255),
                'currency' => $data['currency'],
                'issue_date' => $issue,
                'due_date' => ! empty($data['due_date'])
                    ? Carbon::parse($data['due_date'])
                    : $issue->copy()->addDays(Supplier::query()->findOrFail($data['supplier_id'])->payment_terms_days),
                'subtotal' => $subtotal,
                'tax_total' => $tax,
                'total' => $total,
                'notes' => Sanitizer::text($data['notes'] ?? null, 5000, true),
            ])->save();
            $invoice->refreshPaymentStatus()->save();

            return $invoice;
        });
    }

    public function recordPayment(SupplierInvoice $invoice, array $data, User $user): SupplierInvoice
    {
        return DB::transaction(function () use ($invoice, $data, $user) {
            $invoice = SupplierInvoice::query()->lockForUpdate()->findOrFail($invoice->id);
            $balance = round((float) $invoice->total - (float) $invoice->payments()->sum('amount'), 2);
            if ((float) $data['amount'] > $balance + 0.009) {
                throw ValidationException::withMessages(['amount' => [__('validation.max.numeric', ['attribute' => 'amount', 'max' => number_format(max(0, $balance), 2, '.', '')])]]);
            }
            $invoice->payments()->create([
                'amount' => round((float) $data['amount'], 2),
                'method' => $data['method'],
                'paid_at' => $data['paid_at'],
                'reference' => Sanitizer::text($data['reference'] ?? null, 190),
                'notes' => Sanitizer::text($data['notes'] ?? null, 2000, true),
                'recorded_by' => $user->id,
            ]);
            $invoice->refreshPaymentStatus()->save();

            return $invoice;
        });
    }

    /** Amounts per currency (never added across currencies): [{currency, invoiced, paid, balance, overdue}]. */
    public static function totals(Builder $query): array
    {
        $open = "status IN ('unpaid','partially_paid')";

        return $query->where('status', '!=', 'cancelled')->reorder()
            ->selectRaw("currency, SUM(total) as invoiced, SUM(amount_paid) as paid, SUM(CASE WHEN $open THEN total - amount_paid ELSE 0 END) as balance, "
                ."SUM(CASE WHEN $open AND due_date < ? THEN total - amount_paid ELSE 0 END) as overdue", [today()->toDateString()])
            ->groupBy('currency')->orderByRaw("currency = 'MAD' DESC")->orderBy('currency')->toBase()->get()
            ->map(fn ($r) => ['currency' => $r->currency] + array_map(
                fn ($v) => number_format((float) $v, 2, '.', ''),
                ['invoiced' => $r->invoiced, 'paid' => $r->paid, 'balance' => $r->balance, 'overdue' => $r->overdue],
            ))->all();
    }
}
