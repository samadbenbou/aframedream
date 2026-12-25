<?php

namespace App\Models;

use App\Models\Concerns\HasReference;
use App\Services\ProfilePhoto;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

/** A person working for the company. Dashboard login accounts are User records; user_id links the two when both exist. */
class TeamMember extends Model
{
    use HasReference, SoftDeletes;

    public const DEPARTMENTS = ['management', 'design', 'construction', 'pools', 'solar', 'landscaping', 'sales', 'finance', 'hospitality', 'other'];

    public const CONTRACT_TYPES = ['permanent', 'fixed_term', 'daily', 'freelance', 'intern'];

    public const STATUSES = ['active', 'on_leave', 'left'];

    public const PAY_PERIODS = ['month', 'day', 'hour'];

    protected static string $referencePrefix = 'EMP';

    protected $fillable = [
        'reference', 'user_id', 'full_name', 'job_title', 'department', 'contract_type', 'status', 'email', 'phone', 'city', 'address',
        'national_id', 'cnss_number', 'hire_date', 'end_date', 'pay_amount', 'pay_period', 'emergency_contact', 'notes', 'leave_days_per_year',
    ];

    protected $hidden = ['card_token', 'photo_path'];

    protected $casts = ['hire_date' => 'date', 'end_date' => 'date', 'pay_amount' => 'decimal:2', 'leave_days_per_year' => 'float', 'card_phone' => 'boolean', 'card_email' => 'boolean'];

    protected static function booted(): void
    {
        static::saved(fn (self $m) => ($m->wasRecentlyCreated || $m->wasChanged('user_id')) && ProfilePhoto::adopt($m));
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function leaves()
    {
        return $this->hasMany(LeaveRequest::class);
    }

    public function documents()
    {
        return $this->hasMany(TeamDocument::class);
    }

    public function projects()
    {
        return $this->belongsToMany(ClientProject::class);
    }
}
