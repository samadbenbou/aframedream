<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Route middleware: ability:crm.manage — see config/permissions.php */
class EnsureAbility
{
    public function handle(Request $request, Closure $next, string ...$abilities): Response
    {
        $user = $request->user();
        foreach ($abilities as $ability) {
            if (! $user || ! $user->hasAbility($ability)) {
                abort(403, __('You do not have permission to perform this action.'));
            }
        }

        return $next($request);
    }
}
