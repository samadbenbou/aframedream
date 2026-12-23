<?php

namespace App\Http\Controllers\Web;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Symfony\Component\HttpFoundation\Response;

/** Serves /storage/... when public files are in the database. On a normal server the web server sends them itself. */
class StoredFileController extends Controller
{
    public function __invoke(Request $request, string $path): Response
    {
        $disk = Storage::disk('public');
        abort_unless($disk->exists($path), 404);

        // Uploads get a new name each time, so browsers and the CDN can keep them for a long time.
        $response = response('', 200, [
            'Content-Type' => $disk->mimeType($path) ?: 'application/octet-stream',
            'Cache-Control' => 'public, max-age=2592000, s-maxage=31536000',
            'X-Content-Type-Options' => 'nosniff',
            'Content-Security-Policy' => "default-src 'none'; style-src 'unsafe-inline'; sandbox",
        ]);
        $response->setEtag(md5($path.$disk->lastModified($path)));
        if (! $response->isNotModified($request)) {
            $response->setContent($disk->get($path));
        }

        return $response;
    }
}
