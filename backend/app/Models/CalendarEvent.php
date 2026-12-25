<?php

namespace App\Models;

use App\Models\Concerns\LinksToCrm;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class CalendarEvent extends Model
{
    use LinksToCrm, SoftDeletes;

    public const TYPES = ['meeting', 'site_visit', 'call', 'delivery', 'other'];

    protected $fillable = [
        'title', 'type', 'starts_at', 'ends_at', 'all_day', 'location', 'description', 'is_private', 'reminder_minutes',
        'client_id', 'lead_id', 'client_project_id', 'created_by',
    ];

    protected $casts = [
        'starts_at' => 'datetime', 'ends_at' => 'datetime', 'remind_at' => 'datetime',
        'all_day' => 'boolean', 'is_private' => 'boolean', 'reminder_minutes' => 'integer',
    ];

    protected static function booted(): void
    {
        static::saving(function (self $event) {
            $event->remind_at = $event->reminder_minutes === null ? null : $event->starts_at->copy()->subMinutes($event->reminder_minutes);
        });
        // A meeting booked on the website follows its event, whoever moves or deletes it.
        static::updated(fn (self $event) => $event->wasChanged(['starts_at', 'ends_at'])
            && Appointment::query()->where('calendar_event_id', $event->id)->update(['starts_at' => $event->starts_at, 'ends_at' => $event->ends_at]));
        static::deleted(fn (self $event) => Appointment::query()->where('calendar_event_id', $event->id)->where('status', 'booked')
            ->update(['status' => 'cancelled', 'cancelled_by' => 'staff']));
    }

    public function participants()
    {
        return $this->belongsToMany(User::class)->withPivot('reminded_at');
    }

    /** Private events stay between their creator and participants, whatever the role of the reader. */
    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        return $query->where(fn ($w) => $w->where('is_private', false)->orWhere('created_by', $user->id)
            ->orWhereHas('participants', fn ($p) => $p->whereKey($user->id)));
    }

    public function scopeConcerning(Builder $query, User $user): Builder
    {
        return $query->where(fn ($w) => $w->where('created_by', $user->id)
            ->orWhereHas('participants', fn ($p) => $p->whereKey($user->id)));
    }

    public function canBeSeenBy(User $user): bool
    {
        return ! $this->is_private || $this->created_by === $user->id || $this->participants()->whereKey($user->id)->exists();
    }

    public function canBeEditedBy(User $user): bool
    {
        return $this->created_by === $user->id || ($user->hasAbility('planning.manage') && $this->canBeSeenBy($user));
    }
}
