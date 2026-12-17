<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Erp\PaymentRequest;
use App\Http\Resources\Erp\InvoiceResource;
use App\Models\Invoice;
use App\Models\Payment;
use App\Services\Sanitizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PaymentController extends Controller
{
    private const RELATIONS = ['items', 'client', 'clientProject', 'creator', 'payments.recorder', 'quotation'];

    public function store(PaymentRequest $request, Invoice $invoice): JsonResponse
    {
        $l = $request->user()->locale ?: 'fr';
        if (in_array($invoice->status, ['draft', 'cancelled'], true)) {
            return response()->json(['message' => __('afd.messages.payment_on_draft', [], $l)], 422);
        }
        $data = $request->validated();

        $invoice = DB::transaction(function () use ($invoice, $data, $request) {
            $invoice = Invoice::query()->lockForUpdate()->findOrFail($invoice->id);
            $balance = (float) $invoice->total - (float) $invoice->payments()->sum('amount');
            if ((float) $data['amount'] > round($balance, 2) + 0.009) {
                throw ValidationException::withMessages(['amount' => [__('validation.max.numeric', ['attribute' => 'amount', 'max' => number_format(max(0, $balance), 2, '.', '')])]]);
            }
            $invoice->payments()->create([
                'amount' => round((float) $data['amount'], 2),
                'method' => $data['method'],
                'paid_at' => $data['paid_at'],
                'reference' => Sanitizer::text($data['reference'] ?? null, 190),
                'notes' => Sanitizer::text($data['notes'] ?? null, 2000, true),
                'recorded_by' => $request->user()->id,
            ]);
            $invoice->refreshPaymentStatus()->save();

            return $invoice;
        });

        return (new InvoiceResource($invoice->load(self::RELATIONS)))->response()->setStatusCode(201);
    }

    public function destroy(Payment $payment): InvoiceResource
    {
        $invoice = DB::transaction(function () use ($payment) {
            $invoice = Invoice::query()->lockForUpdate()->findOrFail($payment->invoice_id);
            $payment->delete();
            $invoice->refreshPaymentStatus()->save();

            return $invoice;
        });

        return new InvoiceResource($invoice->load(self::RELATIONS));
    }
}
