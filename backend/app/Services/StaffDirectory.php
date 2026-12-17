<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Collection;

final class StaffDirectory
{
    /** Active staff members holding an ability (optionally only those who opted in to lead notifications). */
    public static function withAbility(string $ability, bool $leadOptIn = false): Collection
    {
        return User::query()->where('is_active', true)
            ->when($leadOptIn, fn ($q) => $q->where('notify_new_leads', true))
            ->get()->filter(fn (User $u) => $u->hasAbility($ability))->values();
    }
}
