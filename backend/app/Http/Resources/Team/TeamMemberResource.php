<?php

namespace App\Http\Resources\Team;

use App\Models\TeamMember;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin TeamMember */
class TeamMemberResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'reference' => $this->reference,
            'full_name' => $this->full_name,
            'job_title' => $this->job_title,
            'department' => $this->department,
            'contract_type' => $this->contract_type,
            'status' => $this->status,
            'email' => $this->email,
            'phone' => $this->phone,
            'city' => $this->city,
            'address' => $this->address,
            'national_id' => $this->national_id,
            'cnss_number' => $this->cnss_number,
            'hire_date' => $this->hire_date?->toDateString(),
            'end_date' => $this->end_date?->toDateString(),
            'pay_amount' => $this->pay_amount,
            'pay_period' => $this->pay_period,
            'emergency_contact' => $this->emergency_contact,
            'notes' => $this->notes,
            'user' => $this->whenLoaded('user', fn () => $this->user ? ['id' => $this->user->id, 'name' => $this->user->name, 'role' => $this->user->role] : null),
            'projects' => $this->whenLoaded('projects', fn () => $this->projects->map(fn ($p) => ['id' => $p->id, 'name' => $p->name, 'status' => $p->status])->values()),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
