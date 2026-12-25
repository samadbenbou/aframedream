<?php

namespace App\Models;

use App\Models\Concerns\HasReference;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

/** Money spent by the company, or advanced by a member of the team who is then paid back. */
class Expense extends Model
{
    use HasReference, SoftDeletes;

    public const STATUSES = ['pending', 'approved', 'refused', 'reimbursed'];

    /** Accepted, so they count in the accounts. */
    public const COUNTED = ['approved', 'reimbursed'];

    protected static string $referencePrefix = 'DEP';

    protected $fillable = [
        'spent_on', 'category', 'label', 'merchant', 'currency', 'total', 'tax_total', 'method', 'team_member_id', 'client_project_id', 'status',
        'decision_note', 'decided_by', 'reimbursed_on', 'reimbursed_method', 'receipt_path', 'receipt_name', 'notes', 'created_by',
    ];

    protected $casts = ['spent_on' => 'date', 'reimbursed_on' => 'date', 'total' => 'decimal:2', 'tax_total' => 'decimal:2'];

    /** @return list<string> */
    public static function categories(): array
    {
        return array_keys(config('accounting.expense_categories'));
    }

    public function scopeCounted(Builder $query): Builder
    {
        return $query->whereIn('status', self::COUNTED);
    }

    /** Accepted and still owed to the person who paid. */
    public function scopeToReimburse(Builder $query): Builder
    {
        return $query->where('status', 'approved')->whereNotNull('team_member_id');
    }

    public function member()
    {
        return $this->belongsTo(TeamMember::class, 'team_member_id')->withTrashed();
    }

    public function clientProject()
    {
        return $this->belongsTo(ClientProject::class);
    }

    public function decider()
    {
        return $this->belongsTo(User::class, 'decided_by');
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
