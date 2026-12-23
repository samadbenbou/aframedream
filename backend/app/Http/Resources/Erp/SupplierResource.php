<?php

namespace App\Http\Resources\Erp;

use App\Models\Supplier;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Supplier */
class SupplierResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        // Bank details are only needed by the people who pay suppliers.
        $canPay = (bool) $request->user()?->hasAbility('purchases.manage');

        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'name' => $this->name,
            'contact_name' => $this->contact_name,
            'category' => $this->category,
            'email' => $this->email,
            'phone' => $this->phone,
            'country' => $this->country,
            'city' => $this->city,
            'address' => $this->address,
            'ice' => $this->ice,
            'tax_id' => $this->tax_id,
            'bank_name' => $this->when($canPay, $this->bank_name),
            'bank_rib' => $this->when($canPay, $this->bank_rib),
            'payment_terms_days' => $this->payment_terms_days,
            'notes' => $this->notes,
            'is_active' => $this->is_active,
            'created_at' => $this->created_at?->toIso8601String(),
            'invoices_count' => $this->whenCounted('invoices'),
            'invoices' => SupplierInvoiceResource::collection($this->whenLoaded('invoices')),
        ];
    }
}
