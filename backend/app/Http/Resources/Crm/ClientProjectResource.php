<?php

namespace App\Http\Resources\Crm;

use App\Models\ClientProject;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin ClientProject */
class ClientProjectResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $ui = $request->user()?->locale ?? 'fr';

        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'name' => $this->name,
            'client_id' => $this->client_id,
            'client' => $this->whenLoaded('client', fn () => $this->client ? ['id' => $this->client->id, 'display_name' => $this->client->display_name] : null),
            'service_id' => $this->service_id,
            'service' => $this->whenLoaded('service', fn () => $this->service ? ['id' => $this->service->id, 'title' => $this->service->tr('title', $ui, true)] : null),
            'manager_id' => $this->manager_id,
            'manager' => $this->whenLoaded('manager', fn () => $this->manager ? ['id' => $this->manager->id, 'name' => $this->manager->name] : null),
            'location' => $this->location,
            'status' => $this->status,
            'start_date' => $this->start_date?->toDateString(),
            'end_date' => $this->end_date?->toDateString(),
            'budget' => $this->budget,
            'currency' => $this->currency,
            'progress' => (int) $this->progress,
            'description' => $this->description,
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
