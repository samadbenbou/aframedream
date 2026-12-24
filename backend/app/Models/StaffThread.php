<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

/** A private conversation between staff: two people (direct_key) or a named group. Only its members can open it. */
class StaffThread extends Model
{
    protected $fillable = ['name', 'direct_key', 'created_by'];

    public function members()
    {
        return $this->belongsToMany(User::class)->withPivot('last_read_at');
    }

    public function messages()
    {
        return $this->hasMany(StaffMessage::class);
    }

    public function latestMessage()
    {
        return $this->hasOne(StaffMessage::class)->ofMany(['created_at' => 'max', 'id' => 'max']);
    }

    public function scopeOf(Builder $query, User $user): Builder
    {
        return $query->whereHas('members', fn ($m) => $m->whereKey($user->id));
    }

    /** Adds unread_count: messages of others since this person last looked. */
    public function scopeWithUnread(Builder $query, User $user): Builder
    {
        return $query->withCount(['messages as unread_count' => fn ($m) => StaffMessage::unreadBy($m, $user)]);
    }
}
