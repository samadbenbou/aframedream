<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Api\Admin\TeamFileController;
use App\Http\Controllers\Controller;
use App\Models\Setting;
use App\Models\TeamMember;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

/** Business card of a member of the team, opened from its QR code. Shows only what was chosen for the card. */
class CardController extends Controller
{
    public function show(string $token): JsonResponse
    {
        $m = $this->member($token);

        return response()->json(['data' => [
            'full_name' => $m->full_name, 'job_title' => $m->job_title, 'phone' => $m->card_phone ? $m->phone : null, 'email' => $m->card_email ? $m->email : null,
            'has_photo' => (bool) $m->photo_path,
        ]])->withHeaders(['Cache-Control' => 'no-store', 'X-Robots-Tag' => 'noindex']);
    }

    public function photo(string $token): Response
    {
        $m = $this->member($token);
        abort_unless($m->photo_path !== null, 404);

        return TeamFileController::image($m->photo_path, 'no-store');
    }

    /** vCard 3.0, which phones offer to add to the contacts. */
    public function contact(Request $request, string $token): Response
    {
        $m = $this->member($token);
        $l = $request->attributes->get('locale', 'fr');
        $e = fn (?string $v) => str_replace(['\\', "\r", "\n", ',', ';'], ['\\\\', '', '\n', '\,', '\;'], (string) $v);
        $parts = explode(' ', $m->full_name, 2);
        $lines = array_filter([
            'BEGIN:VCARD', 'VERSION:3.0', 'N:'.$e($parts[1] ?? '').';'.$e($parts[0]).';;;', 'FN:'.$e($m->full_name),
            'ORG:'.$e(Setting::get('company.name', 'A-FRAME DREAM', $l)),
            $m->job_title ? 'TITLE:'.$e($m->job_title) : null,
            $m->card_phone && $m->phone ? 'TEL;TYPE=CELL,VOICE:'.$e($m->phone) : null,
            $m->card_email && $m->email ? 'EMAIL;TYPE=INTERNET:'.$e($m->email) : null,
            'URL:'.rtrim((string) config('site.frontend_url'), '/'), 'END:VCARD',
        ]);

        return response(implode("\r\n", $lines)."\r\n", 200, [
            'Content-Type' => 'text/vcard; charset=utf-8', 'Cache-Control' => 'no-store',
            'Content-Disposition' => 'attachment; filename="'.(Str::slug($m->full_name) ?: 'contact').'.vcf"',
        ]);
    }

    private function member(string $token): TeamMember
    {
        return TeamMember::query()->where('card_token', $token)->where('status', '!=', 'left')->firstOrFail();
    }
}
