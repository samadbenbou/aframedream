<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\Setting;
use App\Services\BookingService;
use App\Support\Locales;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Validation\Rule;

/** Online booking. Whoever knows the token can see, move or cancel that one appointment. */
class BookingController extends Controller
{
    public function __construct(private BookingService $booking) {}

    public function show(Request $request): JsonResponse
    {
        $request->validate(['moving' => ['nullable', 'string', 'size:48']]);
        $moving = ($token = $request->query('moving')) ? $this->find($token) : null;
        $c = BookingService::config();
        $open = BookingService::isOpen();

        return $this->private(['data' => [
            'open' => $open, 'duration' => $c['duration'], 'places' => $open ? $c['places'] : [], 'timezone' => config('site.timezone'), 'days' => $open ? (object) $this->booking->days($moving) : (object) [],
        ]]);
    }

    public function store(Request $request): JsonResponse
    {
        if (filled($request->input('website'))) {
            return response()->json(['data' => ['reference' => 'RDV-'.now()->format('Y').'-'.random_int(10000, 99999), 'token' => null]], 201); // honeypot: store nothing
        }
        $data = $request->validate([
            'starts_at' => ['required', 'date'],
            'place' => ['required', Rule::in(BookingService::config()['places'])],
            'full_name' => ['required', 'string', 'min:2', 'max:120'],
            'email' => ['required', 'email:rfc', 'max:190'],
            'phone' => ['required', 'string', 'min:6', 'max:40', 'regex:/^[0-9+()\-.\s]+$/'],
            'message' => ['nullable', 'string', 'max:5000'],
            'code' => ['nullable', 'string', 'max:60'],
            'locale' => ['nullable', Rule::in(Locales::ALL)],
            'consent' => ['accepted'],
            'privacy_version' => ['required', 'string', 'max:20'],
            'page_url' => ['nullable', 'string', 'max:500'],
            'utm' => ['nullable', 'array'],
        ]);
        $a = $this->booking->book($data, $request);

        return response()->json(['data' => ['reference' => $a->reference, 'token' => $a->token]], 201);
    }

    public function appointment(string $token): JsonResponse
    {
        return $this->present($this->find($token));
    }

    public function move(Request $request, string $token): JsonResponse
    {
        $data = $request->validate(['starts_at' => ['required', 'date']]);

        return $this->present($this->booking->move($this->find($token), $data['starts_at']));
    }

    public function cancel(string $token): JsonResponse
    {
        return $this->present($this->booking->cancel($this->find($token)));
    }

    /** File that adds the appointment to the visitor's own calendar. */
    public function calendar(string $token): Response
    {
        $a = $this->find($token);
        abort_unless($a->status === 'booked', 404);
        $e = fn (?string $v) => str_replace(['\\', "\r", "\n", ',', ';'], ['\\\\', '', '\n', '\,', '\;'], (string) $v);
        $at = fn ($d) => $d->copy()->utc()->format('Ymd\THis\Z');
        $lines = [
            'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//A-FRAME DREAM//Booking//FR', 'METHOD:PUBLISH', 'BEGIN:VEVENT', 'UID:'.$a->reference.'@aframedream', 'SEQUENCE:'.$a->updated_at->timestamp, 'DTSTAMP:'.$at(now()),
            'DTSTART:'.$at($a->starts_at), 'DTEND:'.$at($a->ends_at), 'SUMMARY:'.$e(Setting::get('company.name', 'A-FRAME DREAM')), 'LOCATION:'.$e($this->where($a)), 'DESCRIPTION:'.$e($a->url()), 'END:VEVENT', 'END:VCALENDAR',
        ];

        return response(implode("\r\n", $lines)."\r\n", 200, ['Content-Type' => 'text/calendar; charset=utf-8', 'Cache-Control' => 'no-store', 'Content-Disposition' => 'attachment; filename="'.$a->reference.'.ics"']);
    }

    private function find(string $token): Appointment
    {
        return Appointment::query()->with('host')->where('token', $token)->firstOrFail();
    }

    private function where(Appointment $a): string
    {
        return match ($a->place) {
            'phone' => $a->phone,
            'office' => (string) Setting::get('contact.address', '', $a->locale),
            'video' => BookingService::config()['video_link'] ?: __('afd.booking.places.video', [], $a->locale),
            default => __('afd.booking.places.site', [], $a->locale),
        };
    }

    private function present(Appointment $a): JsonResponse
    {
        return $this->private(['data' => [
            'reference' => $a->reference, 'status' => $a->status, 'place' => $a->place, 'starts_at' => $a->starts_at->toIso8601String(), 'ends_at' => $a->ends_at->toIso8601String(),
            'where' => $this->where($a), 'video_link' => $a->place === 'video' ? BookingService::config()['video_link'] : null, 'with' => $a->host?->name,
            'can_change' => $a->status === 'booked' && $a->starts_at->isFuture(),
        ]]);
    }

    private function private(array $body): JsonResponse
    {
        return response()->json($body)->withHeaders(['Cache-Control' => 'no-store, private', 'X-Robots-Tag' => 'noindex']);
    }
}
