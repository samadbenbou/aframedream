<?php

namespace App\Http\Resources\Crm;

use App\Http\Resources\Erp\InvoiceSummaryResource;
use App\Http\Resources\Erp\QuotationSummaryResource;
use App\Models\Client;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Client */
class ClientResource extends JsonResource
{
    public ?array $stats = null;

    public function withStats(array $stats): static
    {
        $this->stats = $stats;

        return $this;
    }

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'type' => $this->type,
            'name' => $this->name,
            'company_name' => $this->company_name,
            'display_name' => $this->display_name,
            'email' => $this->email,
            'phone' => $this->phone,
            'country' => $this->country,
            'city' => $this->city,
            'address' => $this->address,
            'ice' => $this->ice,
            'tax_id' => $this->tax_id,
            'locale' => $this->locale,
            'notes' => $this->notes,
            'referral_code' => $this->referral_code,
            'source_lead_id' => $this->source_lead_id,
            'created_at' => $this->created_at?->toIso8601String(),
            'projects_count' => $this->whenCounted('projects'),
            'quotations_count' => $this->whenCounted('quotations'),
            'invoices_count' => $this->whenCounted('invoices'),
            'projects' => ClientProjectResource::collection($this->whenLoaded('projects')),
            'quotations' => QuotationSummaryResource::collection($this->whenLoaded('quotations')),
            'invoices' => InvoiceSummaryResource::collection($this->whenLoaded('invoices')),
            'leads' => LeadResource::collection($this->whenLoaded('leads')),
            'stats' => $this->when($this->stats !== null, fn () => $this->stats),
        ];
    }
}
