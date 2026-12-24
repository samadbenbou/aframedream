<?php

namespace App\Http\Resources\Support;

use App\Models\Ticket;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Ticket */
class TicketResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'subject' => $this->subject,
            'category' => $this->category,
            'priority' => $this->priority,
            'status' => $this->status,
            'source' => $this->source,
            'name' => $this->name,
            'email' => $this->email,
            'phone' => $this->phone,
            'locale' => $this->locale,
            'client' => $this->client ? ['id' => $this->client->id, 'display_name' => $this->client->display_name] : null,
            'client_project' => $this->whenLoaded('clientProject', fn () => $this->clientProject ? ['id' => $this->clientProject->id, 'name' => $this->clientProject->name] : null),
            'assigned_to' => $this->assignee ? ['id' => $this->assignee->id, 'name' => $this->assignee->name] : null,
            'last_message_at' => $this->last_message_at?->toIso8601String(),
            'resolved_at' => $this->resolved_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            $this->mergeWhen($this->resource->relationLoaded('messages'), fn () => [
                'public_path' => $this->resource->publicPath(),
                'messages' => $this->messages->map(fn ($m) => [
                    'id' => $m->id, 'from_client' => $m->from_client, 'is_internal' => $m->is_internal, 'body' => $m->body,
                    'author' => $m->from_client ? $this->name : $m->user?->name, 'created_at' => $m->created_at->toIso8601String(),
                ])->all(),
            ]),
        ];
    }
}
