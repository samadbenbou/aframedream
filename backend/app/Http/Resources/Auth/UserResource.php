<?php

namespace App\Http\Resources\Auth;

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin User */
class UserResource extends JsonResource
{
    public bool $withAbilities = false;

    public function withAbilities(): static
    {
        $this->withAbilities = true;

        return $this;
    }

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'email' => $this->email,
            'role' => $this->role,
            'phone' => $this->phone,
            'job_title' => $this->job_title,
            'locale' => $this->locale,
            'theme' => $this->theme,
            'avatar_url' => $this->avatar_url,
            'is_active' => (bool) $this->is_active,
            'notify_new_leads' => (bool) $this->notify_new_leads,
            'abilities' => $this->when($this->withAbilities, fn () => $this->abilities()),
            'last_login_at' => $this->last_login_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
