<?php

namespace App\Http\Middleware;

use App\Console\Commands\InstallStarterContent;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Process;
use Symfony\Component\HttpFoundation\Response;

/**
 * For hosting services that stop a container when it takes too long to start (Vercel: about 30 seconds). The first
 * request after a new version prepares the database, and the others get a 503 until it is ready: the public pages
 * then show their built-in content.
 */
class PrepareDatabase
{
    public function handle(Request $request, Closure $next): Response
    {
        $ready = storage_path('framework/database-ready');
        if (! config('site.prepare_on_request') || is_file($ready)) {
            return $next($request);
        }

        // In its own process, so the limits set for web requests do not apply.
        $result = Process::path(base_path())->timeout(270)->run(['php', 'artisan', 'app:install', '--migrate', '--no-wait']);
        if ($result->successful()) {
            touch($ready);

            return $next($request);
        }
        if ($result->exitCode() !== InstallStarterContent::BUSY) {
            Log::error('The database could not be prepared.', ['output' => mb_substr($result->output().$result->errorOutput(), -2000)]);
        }

        return response()->json(['message' => 'The site is being prepared. Try again in a minute.'], 503, ['Retry-After' => '30', 'Cache-Control' => 'no-store']);
    }
}
