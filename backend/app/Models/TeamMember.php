<?php

namespace App\Models;

use App\Models\Concerns\HasReference;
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
        'national_id', 'cnss_number', 'hire_date', 'end_date', 'pay_amount', 'pay_period', 'emergency_contact', 'notes',
    ];

    protected $casts = ['hire_date' => 'date', 'end_date' => 'date', 'pay_amount' => 'decimal:2'];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function projects()
    {
        return $this->belongsToMany(ClientProject::class);
    }
}
