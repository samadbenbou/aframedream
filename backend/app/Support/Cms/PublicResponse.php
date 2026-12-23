<?php

namespace App\Support\Cms;

use Illuminate\Http\JsonResponse;

final class PublicResponse
{
    /** Public JSON: browsers keep a copy but revalidate it (ETag → 304), so a saved edit shows on the next page load. Previews are never stored. */
    public static function json(array $payload, bool $preview = false, int $status = 200): JsonResponse
    {
        $response = response()->json($payload, $status, [], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if ($preview) {
            $response->headers->set('Cache-Control', 'private, no-store');
        } else {
            $response->headers->set('Cache-Control', 'public, no-cache');
            if ($seconds = (int) config('site.cdn_cache_seconds')) {
                // Read by the CDN only: it answers at once from its copy and refreshes it in the background.
                $response->headers->set('CDN-Cache-Control', "max-age=$seconds, stale-while-revalidate=2592000");
            }
            $response->setEtag(md5((string) $response->getContent()));
            $response->isNotModified(request());
        }

        return $response;
    }
}
