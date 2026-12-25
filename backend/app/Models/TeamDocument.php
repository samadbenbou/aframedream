<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TeamDocument extends Model
{
    public const TYPES = ['contract', 'identity', 'cnss', 'payslip', 'diploma', 'certificate', 'other'];

    protected $fillable = ['type', 'name', 'path', 'size', 'expires_on', 'is_shared', 'uploaded_by'];

    protected $casts = ['expires_on' => 'date', 'is_shared' => 'boolean'];

    public function member()
    {
        return $this->belongsTo(TeamMember::class, 'team_member_id');
    }
}
