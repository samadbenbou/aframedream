<?php

namespace App\Http\Resources\Chat;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** Visitor-facing conversation (never exposes staff data or internal ids beyond the conversation id). */
class PublicConversationResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'status' => $this->status,
            'visitor_name' => $this->visitor_name,
            'locale' => $this->locale,
            'unread' => (int) $this->unread_for_visitor,
            'created_at' => $this->created_at?->toIso8601String(),
            'last_message_at' => $this->last_message_at?->toIso8601String(),
        ];
    }
}
