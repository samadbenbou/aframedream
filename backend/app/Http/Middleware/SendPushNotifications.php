<?php

namespace App\Http\Middleware;

use App\Services\Push\PushOutbox;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SendPushNotifications
{
    public function __construct(private PushOutbox $outbox) {}

    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);
        $this->outbox->flush();

        return $response;
    }
}
