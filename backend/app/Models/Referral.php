<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Someone who came through a client's code. The reward is owed once their request is won. */
class Referral extends Model
{
    public const STATUSES = ['pending', 'earned', 'paid', 'cancelled'];

    protected $fillable = ['client_id', 'lead_id', 'status', 'reward', 'currency', 'paid_on', 'paid_method', 'expense_id', 'notes'];

    protected $casts = ['reward' => 'decimal:2', 'paid_on' => 'date'];

    public function client()
    {
        return $this->belongsTo(Client::class)->withTrashed();
    }

    public function lead()
    {
        return $this->belongsTo(Lead::class)->withTrashed();
    }
}
