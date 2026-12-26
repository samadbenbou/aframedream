<?php

namespace App\Models;

use App\Models\Concerns\HasReference;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

/** A meeting booked by a visitor on the website. Its calendar event is the one staff move or delete. */
class Appointment extends Model
{
    use HasReference;

    public const PLACES = ['phone', 'video', 'office', 'site'];

    public const TOPICS = ['project', 'investment'];

    /** Free video rooms: whoever knows the address can enter, once the host has opened the room. */
    private const ROOMS = 'https://meet.jit.si/';

    protected static string $referencePrefix = 'RDV';

    protected $fillable = [
        'status', 'cancelled_by', 'place', 'topic', 'video_link', 'starts_at', 'ends_at', 'full_name', 'email', 'phone', 'message', 'locale', 'host_id', 'lead_id', 'calendar_event_id',
    ];

    protected $hidden = ['token'];

    protected $casts = ['starts_at' => 'datetime', 'ends_at' => 'datetime'];

    protected static function booted(): void
    {
        static::creating(fn (self $a) => $a->token ??= Str::random(48));
    }

    public function host()
    {
        return $this->belongsTo(User::class, 'host_id');
    }

    public function lead()
    {
        return $this->belongsTo(Lead::class);
    }

    public function event()
    {
        return $this->belongsTo(CalendarEvent::class, 'calendar_event_id');
    }

    /** Address of the visitor's page, in the language they booked in. */
    public function url(): string
    {
        return $this->bookingUrl().'/'.$this->token;
    }

    /** The page where anyone books, in the visitor's language. */
    public function bookingUrl(): string
    {
        return rtrim((string) config('site.frontend_url'), '/').'/'.$this->locale.'/'.config('site.routes.booking.'.$this->locale);
    }

    public static function newRoom(): string
    {
        return self::ROOMS.'AFrameDream-'.Str::random(24);
    }

    public function hasOwnRoom(): bool
    {
        return str_starts_with((string) $this->video_link, self::ROOMS);
    }

    public function when(string $locale): string
    {
        return $this->starts_at->copy()->setTimezone(config('site.timezone'))->locale($locale)->isoFormat('dddd D MMMM, HH:mm');
    }

    /** Where to meet, in the visitor's language. */
    public function where(): string
    {
        return match ($this->place) {
            'phone' => $this->phone,
            'office' => (string) Setting::get('contact.address', '', $this->locale),
            'video' => $this->video_link ?: __('afd.booking.places.video', [], $this->locale),
            default => __('afd.booking.places.site', [], $this->locale),
        };
    }

    /** The appointment as a calendar file. The visitor's own page is only written in the visitor's file. */
    public function toIcs(?string $with = null): string
    {
        $e = fn (?string $v) => str_replace(['\\', "\r", "\n", ',', ';'], ['\\\\', '', '\n', '\,', '\;'], (string) $v);
        $at = fn ($d) => $d->copy()->utc()->format('Ymd\THis\Z');
        $lines = [
            'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//A-FRAME DREAM//Booking//FR', 'METHOD:PUBLISH', 'BEGIN:VEVENT', 'UID:'.$this->reference.'@aframedream', 'SEQUENCE:'.$this->updated_at->timestamp, 'DTSTAMP:'.$at(now()),
            'DTSTART:'.$at($this->starts_at), 'DTEND:'.$at($this->ends_at), 'SUMMARY:'.$e($with ?? Setting::get('company.name', 'A-FRAME DREAM')), 'LOCATION:'.$e($this->where()),
            'DESCRIPTION:'.$e($with === null ? $this->url() : $this->message), 'END:VEVENT', 'END:VCALENDAR',
        ];

        return implode("\r\n", $lines)."\r\n";
    }
}
