<?php

namespace App\Http\Middleware;

use App\Support\Locales;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/** Resolves the content locale for the request and exposes it as $request->attributes->get('locale'). */
class SetLocale
{
    public function handle(Request $request, Closure $next): Response
    {
        $locale = Locales::fromRequest($request);
        $request->attributes->set('locale', $locale);
        app()->setLocale($locale);

        $response = $next($request);
        $response->headers->set('Content-Language', $locale);
        if (Locales::isValid($request->query('locale'))) {
            return $response;   // the address alone decides the language
        }
        $response->headers->set('Vary', trim(($response->headers->get('Vary') ? $response->headers->get('Vary').', ' : '').'Accept-Language, X-Locale', ', '));

        return $response;
    }
}
