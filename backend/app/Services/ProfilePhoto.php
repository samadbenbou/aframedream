<?php

namespace App\Services;

use App\Models\TeamMember;
use App\Models\User;
use Illuminate\Support\Facades\Storage;

/** One photo per person: the staff record holds it when the account is linked to one, otherwise the account does. */
final class ProfilePhoto
{
    public static function path(User $user): ?string
    {
        return $user->teamMember?->photo_path ?? $user->avatar_path;
    }

    public static function set(User $user, string $bytes): void
    {
        $path = ImageStore::photo($bytes, 'team-photos');
        self::replace($user, $path);
    }

    public static function remove(User $user): void
    {
        self::replace($user, null);
    }

    /** An account that gets a staff record brings its photo, unless the record has one. */
    public static function adopt(TeamMember $member): void
    {
        $user = $member->user_id ? $member->user()->first() : null;
        if ($user?->avatar_path && ! $member->photo_path) {
            $member->forceFill(['photo_path' => $user->avatar_path])->saveQuietly();
            $user->forceFill(['avatar_path' => null])->save();
        }
    }

    private static function replace(User $user, ?string $path): void
    {
        $member = $user->teamMember;
        $old = array_filter([$member?->photo_path, $user->avatar_path]);
        $member?->forceFill(['photo_path' => $path])->save();
        $user->forceFill(['avatar_path' => $member ? null : $path])->save();
        Storage::disk('local')->delete($old);
    }
}
