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

    protected static string $referencePrefix = 'RDV';

    protected $fillable = [
        'status', 'cancelled_by', 'place', 'starts_at', 'ends_at', 'full_name', 'email', 'phone', 'message', 'locale', 'host_id', 'lead_id', 'calendar_event_id',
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
        return rtrim((string) config('site.frontend_url'), '/').'/'.$this->locale.'/'.config('site.routes.booking.'.$this->locale).'/'.$this->token;
    }
}
