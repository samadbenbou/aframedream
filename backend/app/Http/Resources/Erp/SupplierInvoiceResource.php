<?php

namespace App\Http\Resources\Erp;

use App\Models\SupplierInvoice;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin SupplierInvoice */
class SupplierInvoiceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'supplier_number' => $this->supplier_number,
            'supplier' => $this->whenLoaded('supplier', fn () => ['id' => $this->supplier->id, 'name' => $this->supplier->name]),
            'client_project' => $this->whenLoaded('clientProject', fn () => $this->clientProject ? ['id' => $this->clientProject->id, 'name' => $this->clientProject->name] : null),
            'subject' => $this->subject,
            'currency' => $this->currency,
            'status' => $this->is_overdue ? 'overdue' : $this->status,
            'issue_date' => $this->issue_date?->toDateString(),
            'due_date' => $this->due_date?->toDateString(),
            'subtotal' => $this->subtotal,
            'tax_total' => $this->tax_total,
            'total' => $this->total,
            'amount_paid' => $this->amount_paid,
            'balance_due' => $this->balance_due,
            'notes' => $this->notes,
            'attachment_name' => $this->attachment_name,
            'payments' => $this->whenLoaded('payments', fn () => $this->payments->map(fn ($p) => [
                'id' => $p->id,
                'amount' => $p->amount,
                'method' => $p->method,
                'paid_at' => $p->paid_at?->toDateString(),
                'reference' => $p->reference,
                'notes' => $p->notes,
                'recorded_by' => $p->recorder ? ['id' => $p->recorder->id, 'name' => $p->recorder->name] : null,
            ])),
            'created_by' => $this->whenLoaded('creator', fn () => $this->creator ? ['id' => $this->creator->id, 'name' => $this->creator->name] : null),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
