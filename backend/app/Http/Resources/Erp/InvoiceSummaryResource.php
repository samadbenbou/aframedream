<?php

namespace App\Http\Resources\Erp;

use App\Models\Invoice;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Invoice */
class InvoiceSummaryResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'number' => $this->number,
            'status' => $this->status,
            'issue_date' => $this->issue_date?->toDateString(),
            'due_date' => $this->due_date?->toDateString(),
            'subject' => $this->subject,
            'total' => $this->total,
            'amount_paid' => $this->amount_paid,
            'balance_due' => $this->balance_due,
            'currency' => $this->currency,
            'client' => $this->whenLoaded('client', fn () => $this->client ? ['id' => $this->client->id, 'display_name' => $this->client->display_name] : null),
        ];
    }
}
