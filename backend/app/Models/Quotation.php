<?php

namespace App\Models;

use App\Models\Concerns\HasLineItems;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Quotation extends Model
{
    use HasLineItems, SoftDeletes;

    public const STATUSES = ['draft', 'sent', 'accepted', 'rejected', 'expired', 'converted'];

    public const NUMBER_PREFIX = 'DEV';

    protected $fillable = [
        'number', 'client_id', 'lead_id', 'client_project_id', 'locale', 'currency', 'status', 'issue_date', 'valid_until',
        'subject', 'notes', 'terms', 'subtotal', 'discount_total', 'tax_total', 'total', 'created_by', 'sent_at', 'accepted_at',
    ];

    protected $casts = [
        'issue_date' => 'date', 'valid_until' => 'date', 'sent_at' => 'datetime', 'accepted_at' => 'datetime',
        'subtotal' => 'decimal:2', 'discount_total' => 'decimal:2', 'coupon_value' => 'decimal:2', 'coupon_discount' => 'decimal:2', 'tax_total' => 'decimal:2', 'total' => 'decimal:2',
    ];

    protected static function booted(): void
    {
        static::creating(function (Quotation $q) {
            if (empty($q->number)) {
                $year = (int) ($q->issue_date ? $q->issue_date->format('Y') : now()->format('Y'));
                $q->number = sprintf('%s-%d-%04d', self::NUMBER_PREFIX, $year, DocumentSequence::next('quotation', $year));
            }
        });
    }

    public function items()
    {
        return $this->hasMany(QuotationItem::class)->orderBy('sort_order')->orderBy('id');
    }

    public function client()
    {
        return $this->belongsTo(Client::class)->withTrashed();
    }

    public function lead()
    {
        return $this->belongsTo(Lead::class);
    }

    public function clientProject()
    {
        return $this->belongsTo(ClientProject::class);
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function invoices()
    {
        return $this->hasMany(Invoice::class);
    }
}
