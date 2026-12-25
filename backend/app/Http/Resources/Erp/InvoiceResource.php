<?php

namespace App\Http\Resources\Erp;

use App\Http\Resources\Crm\ClientResource;
use App\Models\Invoice;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Invoice */
class InvoiceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'number' => $this->number,
            'status' => $this->status,
            'locale' => $this->locale,
            'currency' => $this->currency,
            'client_id' => $this->client_id,
            'client' => $this->whenLoaded('client', fn () => new ClientResource($this->client)),
            'quotation_id' => $this->quotation_id,
            'quotation' => $this->whenLoaded('quotation', fn () => $this->quotation ? ['id' => $this->quotation->id, 'number' => $this->quotation->number] : null),
            'client_project_id' => $this->client_project_id,
            'client_project' => $this->whenLoaded('clientProject', fn () => $this->clientProject ? ['id' => $this->clientProject->id, 'name' => $this->clientProject->name] : null),
            'issue_date' => $this->issue_date?->toDateString(),
            'due_date' => $this->due_date?->toDateString(),
            'subject' => $this->subject,
            'notes' => $this->notes,
            'terms' => $this->terms,
            'items' => LineItemResource::collection($this->whenLoaded('items')),
            'payments' => PaymentResource::collection($this->whenLoaded('payments')),
            'subtotal' => $this->subtotal,
            'discount_total' => $this->discount_total,
            'coupon' => $this->coupon_code ? ['code' => $this->coupon_code, 'type' => $this->coupon_type, 'value' => $this->coupon_value, 'discount' => $this->coupon_discount] : null,
            'tax_total' => $this->tax_total,
            'total' => $this->total,
            'amount_paid' => $this->amount_paid,
            'balance_due' => $this->balance_due,
            'tax_breakdown' => $this->when($this->relationLoaded('items'), fn () => $this->taxBreakdown()),
            'issued_at' => $this->issued_at?->toIso8601String(),
            'paid_at' => $this->paid_at?->toIso8601String(),
            'created_by' => $this->whenLoaded('creator', fn () => $this->creator ? ['id' => $this->creator->id, 'name' => $this->creator->name] : null),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
