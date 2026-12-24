<?php

namespace App\Models;

use App\Models\Concerns\HasReference;
use App\Models\Concerns\LinksToCrm;
use App\Support\Locales;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

/** A client's question or problem after the sale. The client follows it on a page whose address holds the token. */
class Ticket extends Model
{
    use HasReference, LinksToCrm, SoftDeletes;

    public const CATEGORIES = ['question', 'defect', 'maintenance', 'billing', 'other'];

    /** waiting: the next word is the client's. */
    public const STATUSES = ['open', 'in_progress', 'waiting', 'resolved'];

    public const ACTIVE_STATUSES = ['open', 'in_progress', 'waiting'];

    protected static string $referencePrefix = 'SAV';

    protected $attributes = ['status' => 'open', 'priority' => 'normal', 'category' => 'question', 'source' => 'staff'];

    protected $fillable = [
        'subject', 'category', 'priority', 'status', 'source', 'name', 'email', 'phone', 'locale', 'client_id', 'client_project_id',
        'assigned_to', 'created_by', 'consent_at', 'privacy_version',
    ];

    protected $hidden = ['token'];

    protected $casts = ['last_message_at' => 'datetime', 'resolved_at' => 'datetime', 'consent_at' => 'datetime'];

    protected static function booted(): void
    {
        static::creating(function (self $ticket) {
            $ticket->token = Str::random(48);
            $ticket->last_message_at ??= now();
        });
        static::saving(function (self $ticket) {
            if ($ticket->isDirty('status')) {
                $ticket->resolved_at = $ticket->status === 'resolved' ? now() : null;
            }
        });
    }

    public function messages()
    {
        return $this->hasMany(TicketMessage::class)->orderBy('created_at')->orderBy('id');
    }

    public function assignee()
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function publicPath(): string
    {
        return '/'.(Locales::isValid($this->locale) ? $this->locale : 'fr').'/support/'.$this->token;
    }
}
