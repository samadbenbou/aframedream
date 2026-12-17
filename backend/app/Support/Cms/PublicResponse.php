<?php

namespace App\Support\Cms;

use Illuminate\Http\JsonResponse;

final class PublicResponse
{
    /** JSON response with public caching (or no-store for previews). */
    public static function json(array $payload, bool $preview = false, int $status = 200): JsonResponse
    {
        $response = response()->json($payload, $status, [], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if ($preview) {
            $response->headers->set('Cache-Control', 'private, no-store');
        } else {
            $response->headers->set('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
        }

        return $response;
    }
}
