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
            $response->setEtag(md5((string) $response->getContent()));
            $response->isNotModified(request());
        }

        return $response;
    }
}
