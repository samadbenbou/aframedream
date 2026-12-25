<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

class Coupon extends Model
{
    public const TYPES = ['percent', 'amount'];

    protected $fillable = ['code', 'label', 'type', 'value', 'currency', 'starts_on', 'ends_on', 'max_uses', 'is_active', 'client_id', 'created_by'];

    protected $casts = ['value' => 'decimal:2', 'starts_on' => 'date', 'ends_on' => 'date', 'is_active' => 'boolean', 'max_uses' => 'integer'];

    protected $attributes = ['is_active' => true];

    public static function normalize(?string $code): string
    {
        return Str::upper((string) preg_replace('/\s+/', '', (string) $code));
    }

    public function client()
    {
        return $this->belongsTo(Client::class);
    }

    /** A refused quotation gives the use back. */
    public function quotations()
    {
        return $this->hasMany(Quotation::class)->whereNotIn('status', ['rejected', 'expired']);
    }

    /** An invoice made from a quotation is the same use. */
    public function invoices()
    {
        return $this->hasMany(Invoice::class)->whereNull('quotation_id')->where('status', '!=', 'cancelled');
    }

    public function scopeWithUses(Builder $query): Builder
    {
        return $query->withCount(['quotations', 'invoices']);
    }
}
