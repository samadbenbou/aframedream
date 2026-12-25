<?php

namespace App\Models;

use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class LeaveRequest extends Model
{
    public const TYPES = ['annual', 'sick', 'family', 'maternity', 'unpaid', 'other'];

    public const STATUSES = ['pending', 'approved', 'refused', 'cancelled'];

    protected $attributes = ['type' => 'annual', 'status' => 'pending'];

    protected $fillable = ['team_member_id', 'type', 'starts_on', 'ends_on', 'days', 'reason', 'status', 'decision_note', 'decided_by', 'decided_at', 'created_by'];

    protected $casts = ['starts_on' => 'date', 'ends_on' => 'date', 'decided_at' => 'datetime', 'days' => 'float'];

    public function member()
    {
        return $this->belongsTo(TeamMember::class, 'team_member_id')->withTrashed();
    }

    public function decider()
    {
        return $this->belongsTo(User::class, 'decided_by');
    }

    public function scopeOverlapping(Builder $query, string $from, string $to): Builder
    {
        return $query->where('starts_on', '<=', $to)->where('ends_on', '>=', $from);
    }

    /** Every day but Sundays. Public holidays are not known here: whoever decides can correct the number. */
    public static function countDays(string $from, string $to): int
    {
        $days = 0;
        for ($d = CarbonImmutable::parse($from), $end = CarbonImmutable::parse($to); $d <= $end; $d = $d->addDay()) {
            $days += $d->isSunday() ? 0 : 1;
        }

        return $days;
    }
}
