<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LeadActivity extends Model
{
    public const TYPES = ['note', 'call', 'email', 'meeting', 'whatsapp', 'status_change', 'assignment', 'system'];

    protected $fillable = ['lead_id', 'user_id', 'type', 'body', 'data', 'occurred_at'];

    protected $casts = ['data' => 'array', 'occurred_at' => 'datetime'];

    public function lead()
    {
        return $this->belongsTo(Lead::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
