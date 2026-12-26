<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Appointment;
use App\Models\Setting;
use App\Services\BookingService;
use App\Support\Cms\CmsCache;
use App\Support\Paged;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Meetings booked on the website, and the opening hours of the booking page. */
class AppointmentController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $q = Appointment::query()->with('host:id,name');
        match ($request->query('when', 'upcoming')) {
            'past' => $q->where('status', 'booked')->where('ends_at', '<', now())->orderByDesc('starts_at'),
            'cancelled' => $q->where('status', 'cancelled')->orderByDesc('starts_at'),
            default => $q->where('status', 'booked')->where('ends_at', '>=', now())->orderBy('starts_at'),
        };
        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
            $q->where(fn ($w) => $w->where('full_name', 'like', $like)->orWhere('email', 'like', $like)->orWhere('phone', 'like', $like)->orWhere('reference', 'like', $like));
        }

        return Paged::json($q->paginate(25), fn (Appointment $a) => [
            'id' => $a->id, 'reference' => $a->reference, 'status' => $a->status, 'cancelled_by' => $a->cancelled_by, 'place' => $a->place, 'topic' => $a->topic, 'video_link' => $a->status === 'booked' ? $a->video_link : null, 'own_room' => $a->hasOwnRoom(),
            'starts_at' => $a->starts_at->toIso8601String(), 'ends_at' => $a->ends_at->toIso8601String(), 'full_name' => $a->full_name, 'email' => $a->email, 'phone' => $a->phone,
            'message' => $a->message, 'locale' => $a->locale, 'host' => $a->host ? ['id' => $a->host->id, 'name' => $a->host->name] : null, 'lead_id' => $a->lead_id,
            'calendar_event_id' => $a->status === 'booked' ? $a->calendar_event_id : null, 'url' => $a->url(),
        ]);
    }

    public function settings(): JsonResponse
    {
        return response()->json(['data' => BookingService::config() + ['open' => BookingService::isOpen()]]);
    }

    public function updateSettings(Request $request): JsonResponse
    {
        $time = ['required', 'date_format:H:i'];
        $data = $request->validate([
            'enabled' => ['required', 'boolean'],
            'duration' => ['required', 'integer', Rule::in([15, 20, 30, 45, 60, 90, 120])],
            'notice_hours' => ['required', 'integer', 'min:0', 'max:336'],
            'horizon_days' => ['required', 'integer', 'min:1', 'max:90'],
            'places' => ['present', 'array', 'required_if:enabled,true'],
            'places.*' => [Rule::in(Appointment::PLACES)],
            'video_link' => ['nullable', 'url:https', 'max:190'],
            'host_ids' => ['present', 'array', 'max:20', 'required_if:enabled,true'],
            'host_ids.*' => ['integer', Rule::exists('users', 'id')->where('is_active', true)],
            'hours' => ['required', 'array:1,2,3,4,5,6,7'],
            'hours.*' => ['array', 'max:4'],
            'hours.*.*' => ['array', 'size:2'],
            'hours.*.*.0' => $time,
            'hours.*.*.1' => [...$time, 'after:hours.*.*.0'],
            'closed' => ['present', 'array', 'max:200'],
            'closed.*' => ['date_format:Y-m-d'],
        ]);
        $data['host_ids'] = array_values(array_unique(array_map('intval', $data['host_ids'])));
        $data['places'] = array_values(array_intersect(Appointment::PLACES, $data['places']));
        $data['closed'] = collect($data['closed'])->unique()->sort()->values()->all();
        $data['hours'] = collect(range(1, 7))->mapWithKeys(fn ($d) => [(string) $d => collect($data['hours'][$d] ?? [])->sortBy(0)->values()->all()])->all();
        Setting::put(BookingService::SETTING, $data, 'booking', false, false);
        CmsCache::bump(); // the site shows or hides its booking links

        return $this->settings();
    }
}
