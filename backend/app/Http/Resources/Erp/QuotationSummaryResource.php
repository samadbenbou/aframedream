<?php

namespace App\Http\Resources\Erp;

use App\Models\Quotation;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Quotation */
class QuotationSummaryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'number' => $this->number,
            'status' => $this->status,
            'issue_date' => $this->issue_date?->toDateString(),
            'valid_until' => $this->valid_until?->toDateString(),
            'subject' => $this->subject,
            'total' => $this->total,
            'currency' => $this->currency,
            'client' => $this->whenLoaded('client', fn () => $this->client ? ['id' => $this->client->id, 'display_name' => $this->client->display_name] : null),
        ];
    }
}
