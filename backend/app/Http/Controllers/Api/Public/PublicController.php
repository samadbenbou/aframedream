<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Controller;
use App\Support\Cms\Preview;
use App\Support\Locales;
use Illuminate\Http\Request;

/** Shared helpers for public (localized) content controllers. */
abstract class PublicController extends Controller
{
    protected function locale(Request $request): string
    {
        return (string) ($request->attributes->get('locale') ?? Locales::DEFAULT);
    }

    /** Resolve preview mode once per request and expose it to resources. */
    protected function preview(Request $request): bool
    {
        if (! $request->attributes->has('cms_preview')) {
            $request->attributes->set('cms_preview', Preview::enabled($request));
        }

        return (bool) $request->attributes->get('cms_preview');
    }
}
