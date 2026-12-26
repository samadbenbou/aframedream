<?php

use App\Http\Middleware\EnsureAbility;
use App\Http\Middleware\EnsureUserIsActive;
use App\Http\Middleware\PrepareDatabase;
use App\Http\Middleware\SendPushNotifications;
use App\Http\Middleware\SetLocale;
use App\Http\Middleware\StatefulDashboardRequests;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withBroadcasting(__DIR__.'/../routes/channels.php', ['middleware' => ['web', 'auth:sanctum']])
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->prepend(PrepareDatabase::class);
        $middleware->append(SendPushNotifications::class);
        $middleware->api(prepend: [StatefulDashboardRequests::class]);
        $middleware->validateCsrfTokens(except: ['api/v1/email/*']); // sent by mail programs too; the token in the address is the key
        $middleware->trustProxies(at: '*');
        $middleware->alias([
            'locale' => SetLocale::class,
            'ability' => EnsureAbility::class,
            'active' => EnsureUserIsActive::class,
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(fn ($request) => $request->is('api/*') || $request->expectsJson());
    })->create();
