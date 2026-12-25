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
            'leave_days_per_year' => $this->leave_days_per_year,
            // Changes with the picture, so that a new one is not hidden by the browser's copy.
            'photo_url' => $this->photo_path ? '/api/v1/admin/team-members/'.$this->id.'/photo?v='.substr(md5($this->photo_path), 0, 8) : null,
            'card_path' => $this->card_token ? '/fr/card/'.$this->card_token : null,
            'card_phone' => $this->card_phone,
            'card_email' => $this->card_email,
            'emergency_contact' => $this->emergency_contact,
            'notes' => $this->notes,
            'user' => $this->whenLoaded('user', fn () => $this->user ? ['id' => $this->user->id, 'name' => $this->user->name, 'role' => $this->user->role] : null),
            'projects' => $this->whenLoaded('projects', fn () => $this->projects->map(fn ($p) => ['id' => $p->id, 'name' => $p->name, 'status' => $p->status])->values()),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
