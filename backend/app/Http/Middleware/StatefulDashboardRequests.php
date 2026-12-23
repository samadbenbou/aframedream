<?php

namespace App\Http\Middleware;

use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;

/**
 * Sessions are for the dashboard, the chat and the forms. Reading public content needs none, and without a cookie
 * a CDN may keep the answer. Previews (?preview=1) do need one, to recognize the editor.
 */
class StatefulDashboardRequests extends EnsureFrontendRequestsAreStateful
{
    private const CONTENT = [
        'api/v1/site', 'api/v1/pages/*', 'api/v1/services', 'api/v1/services/*', 'api/v1/projects', 'api/v1/projects/*',
        'api/v1/blog', 'api/v1/blog/*', 'api/v1/faqs', 'api/v1/gallery', 'api/v1/collections/*',
    ];

    public static function fromFrontend($request)
    {
        if ($request->isMethodCacheable() && $request->is(self::CONTENT) && ! $request->boolean('preview')) {
            return false;
        }

        return parent::fromFrontend($request);
    }
}
