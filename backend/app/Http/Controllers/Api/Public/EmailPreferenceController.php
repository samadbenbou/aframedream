<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Controller;
use App\Models\EmailPreference;
use App\Support\Cms\ContactDetails;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/** The page behind the unsubscribe link. Opening it changes nothing, because mail scanners open every link: a button does. */
class EmailPreferenceController extends Controller
{
    public function show(Request $request, string $token): Response
    {
        return $this->page($request, $this->find($token));
    }

    /** Also called by mail programs (one-click unsubscribe), which send no "action". */
    public function update(Request $request, string $token): Response
    {
        $preference = $this->find($token);
        if ($request->input('action') === 'subscribe') {
            $preference->update(['unsubscribed_at' => null]);
        } elseif (! $preference->unsubscribed_at) {
            $preference->update(['unsubscribed_at' => now()]);
        }

        return $this->page($request, $preference);
    }

    private function find(string $token): EmailPreference
    {
        return EmailPreference::query()->where('token', $token)->firstOrFail();
    }

    private function page(Request $request, EmailPreference $preference): Response
    {
        $l = $request->attributes->get('locale', 'fr');

        return response()->view('mail.preferences', [
            'l' => $l,
            'rtl' => $l === 'ar',
            'email' => $preference->email,
            'unsubscribed' => (bool) $preference->unsubscribed_at,
            'contact' => ContactDetails::for($l),
        ])->header('X-Robots-Tag', 'noindex')->header('Cache-Control', 'no-store')->header('Referrer-Policy', 'no-referrer');
    }
}
