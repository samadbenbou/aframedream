<?php

namespace App\Models;

use App\Models\Concerns\HasReference;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

/** A text to be signed. Once sent it can no longer change: the signer signs exactly what was sent. */
class Contract extends Model
{
    use HasReference, SoftDeletes;

    public const KINDS = ['client', 'employment', 'supplier', 'other'];

    public const STATUSES = ['draft', 'sent', 'signed', 'declined', 'cancelled'];

    protected static string $referencePrefix = 'CTR';

    protected $attributes = ['kind' => 'client', 'status' => 'draft', 'locale' => 'fr'];

    protected $fillable = [
        'kind', 'title', 'locale', 'body', 'client_id', 'client_project_id', 'team_member_id', 'supplier_id',
        'signer_name', 'signer_email', 'signer_phone', 'expires_on', 'created_by',
    ];

    protected $hidden = ['token'];

    protected $casts = [
        'expires_on' => 'date', 'sent_at' => 'datetime', 'viewed_at' => 'datetime', 'signed_at' => 'datetime', 'declined_at' => 'datetime', 'company_signed_at' => 'datetime',
    ];

    protected static function booted(): void
    {
        static::creating(fn (self $c) => $c->token ??= Str::random(48));
    }

    public function client()
    {
        return $this->belongsTo(Client::class);
    }

    public function clientProject()
    {
        return $this->belongsTo(ClientProject::class);
    }

    public function teamMember()
    {
        return $this->belongsTo(TeamMember::class);
    }

    public function supplier()
    {
        return $this->belongsTo(Supplier::class);
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /** Kinds this person may open or change: employment contracts go with staff records, the others with contracts. */
    public static function kindsFor(User $user, bool $manage = false): array
    {
        $verb = $manage ? 'manage' : 'view';

        return array_values(array_filter(self::KINDS, fn ($k) => $user->hasAbility(($k === 'employment' ? 'team.' : 'contracts.').$verb)));
    }

    public function scopeVisibleTo(Builder $query, User $user): Builder
    {
        return $query->whereIn('kind', self::kindsFor($user));
    }

    public function isExpired(): bool
    {
        return $this->status === 'sent' && $this->expires_on && $this->expires_on->toDateString() < now(config('site.timezone'))->toDateString();
    }

    public function hash(): string
    {
        return hash('sha256', implode("\n", [$this->reference, $this->title, $this->signer_name, $this->body]));
    }

    public function publicPath(): string
    {
        return '/'.$this->locale.'/signature/'.$this->token;
    }
}
