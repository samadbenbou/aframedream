<?php

namespace App\Http\Resources\Chat;

use App\Models\Message;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin Message */
class ChatMessageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'sender_type' => $this->sender_type,
            'body' => $this->body,
            // Staff first name only on the public side; full name is fine for staff
            'author' => $this->sender_type === 'staff' && $this->relationLoaded('user') && $this->user
                ? ($request->is('api/v1/admin/*') ? $this->user->name : strtok($this->user->name, ' '))
                : null,
            'read_at' => $this->read_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
