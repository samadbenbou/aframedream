<?php

namespace App\Http\Resources\Planning;

use App\Models\CalendarEvent;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin CalendarEvent */
class CalendarEventResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'type' => $this->type,
            'all_day' => $this->all_day,
            'starts_at' => $this->all_day ? $this->starts_at->toDateString() : $this->starts_at->toIso8601String(),
            'ends_at' => $this->all_day ? $this->ends_at->toDateString() : $this->ends_at->toIso8601String(),
            'location' => $this->location,
            'description' => $this->description,
            'is_private' => $this->is_private,
            'reminder_minutes' => $this->reminder_minutes,
            'participants' => $this->participants->map(fn ($u) => ['id' => $u->id, 'name' => $u->name])->values(),
            'created_by' => $this->creator ? ['id' => $this->creator->id, 'name' => $this->creator->name] : null,
            'can_edit' => $this->resource->canBeEditedBy($request->user()),
        ] + CrmLinks::for($this->resource, $request->user());
    }
}
