<?php

namespace App\Support\Cms;

use App\Support\Locales;
use Illuminate\Http\Request;

/** ?preview=1 bypasses publication filters for authenticated staff with the cms.manage ability. */
final class Preview
{
    public static function enabled(Request $request): bool
    {
        if (! $request->boolean('preview')) {
            return false;
        }
        $user = auth('sanctum')->user();

        return $user !== null && method_exists($user, 'hasAbility') && $user->hasAbility('cms.manage');
    }

    public static function locale(Request $request): string
    {
        return (string) ($request->attributes->get('locale') ?? Locales::DEFAULT);
    }
}
