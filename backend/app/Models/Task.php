<?php

namespace App\Models;

use App\Models\Concerns\LinksToCrm;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Task extends Model
{
    use LinksToCrm, SoftDeletes;

    public const STATUSES = ['todo', 'in_progress', 'done'];

    public const OPEN_STATUSES = ['todo', 'in_progress'];

    public const PRIORITIES = ['low', 'normal', 'high', 'urgent'];

    protected $attributes = ['status' => 'todo', 'priority' => 'normal'];

    protected $fillable = [
        'title', 'description', 'status', 'priority', 'due_date', 'assigned_to', 'client_id', 'lead_id', 'client_project_id', 'created_by',
    ];

    protected $casts = ['due_date' => 'date', 'completed_at' => 'datetime', 'due_notified_at' => 'datetime'];

    protected static function booted(): void
    {
        static::saving(function (self $task) {
            if ($task->isDirty('status')) {
                $task->completed_at = $task->status === 'done' ? now() : null;
            }
            if ($task->isDirty(['due_date', 'assigned_to'])) {
                $task->due_notified_at = null;
            }
        });
    }

    public function assignee()
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    /** Everyone sees the tasks they created or received; planning.manage sees all of them. */
    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        return $user->hasAbility('planning.manage') ? $query
            : $query->where(fn ($w) => $w->where('created_by', $user->id)->orWhere('assigned_to', $user->id));
    }

    public function canBeEditedBy(User $user): bool
    {
        return $this->created_by === $user->id || $user->hasAbility('planning.manage');
    }

    public function isOverdue(): bool
    {
        return $this->status !== 'done' && $this->due_date !== null && $this->due_date->toDateString() < self::today();
    }

    /** Today's date where the company works, not at the server. */
    public static function today(): string
    {
        return now(config('site.timezone'))->toDateString();
    }
}
