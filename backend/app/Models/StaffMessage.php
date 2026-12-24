<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class StaffMessage extends Model
{
    public const UPDATED_AT = null;

    protected $dateFormat = 'Y-m-d H:i:s.u';

    protected $fillable = ['user_id', 'body', 'deleted_at'];

    protected $casts = ['created_at' => 'datetime', 'deleted_at' => 'datetime'];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public static function unreadBy($query, User $user)
    {
        return $query->whereNull('deleted_at')
            ->where(fn ($w) => $w->whereNull('user_id')->orWhere('user_id', '!=', $user->id))
            ->whereExists(fn ($p) => $p->selectRaw('1')->from('staff_thread_user')
                ->whereColumn('staff_thread_user.staff_thread_id', 'staff_messages.staff_thread_id')->where('staff_thread_user.user_id', $user->id)
                ->where(fn ($d) => $d->whereNull('last_read_at')->orWhereColumn('last_read_at', '<', 'staff_messages.created_at')));
    }
}
