<?php

namespace App\Http\Resources\Chat;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Staff-facing conversation. The visitor's public token is never included. */
class ConversationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'visitor_name' => $this->visitor_name,
            'visitor_email' => $this->visitor_email,
            'visitor_phone' => $this->visitor_phone,
            'locale' => $this->locale,
            'status' => $this->status,
            'unread_for_staff' => (int) $this->unread_for_staff,
            'unread_for_visitor' => (int) $this->unread_for_visitor,
            'page_url' => $this->page_url,
            'last_message_at' => $this->last_message_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'latest_message' => $this->whenLoaded('latestMessage', fn () => $this->latestMessage ? new ChatMessageResource($this->latestMessage) : null),
            'assigned_to' => $this->whenLoaded('assignee', fn () => $this->assignee ? ['id' => $this->assignee->id, 'name' => $this->assignee->name] : null),
            'lead_id' => $this->lead_id,
            'messages' => ChatMessageResource::collection($this->whenLoaded('messages')),
        ];
    }
}
