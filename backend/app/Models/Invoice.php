<?php

namespace App\Models;

use App\Models\Concerns\HasLineItems;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Invoice extends Model
{
    use HasLineItems, SoftDeletes;

    public const STATUSES = ['draft', 'issued', 'partially_paid', 'paid', 'overdue', 'cancelled'];

    public const NUMBER_PREFIX = 'FAC';

    protected $fillable = [
        'number', 'client_id', 'quotation_id', 'client_project_id', 'locale', 'currency', 'status', 'issue_date', 'due_date',
        'subject', 'notes', 'terms', 'subtotal', 'discount_total', 'tax_total', 'total', 'amount_paid', 'created_by',
        'issued_at', 'paid_at',
    ];

    protected $casts = [
        'issue_date' => 'date', 'due_date' => 'date', 'issued_at' => 'datetime', 'paid_at' => 'datetime',
        'subtotal' => 'decimal:2', 'discount_total' => 'decimal:2', 'coupon_value' => 'decimal:2', 'coupon_discount' => 'decimal:2', 'tax_total' => 'decimal:2', 'total' => 'decimal:2',
        'amount_paid' => 'decimal:2',
    ];

    protected $appends = ['balance_due'];

    public function getBalanceDueAttribute(): string
    {
        return number_format(max(0, (float) $this->total - (float) $this->amount_paid), 2, '.', '');
    }

    /** Assign the legal sequential number (FAC-YYYY-NNNN) when the invoice is issued. Drafts stay unnumbered. */
    public function assignNumber(): void
    {
        if (empty($this->number)) {
            $year = (int) ($this->issue_date ? $this->issue_date->format('Y') : now()->format('Y'));
            $this->number = sprintf('%s-%d-%04d', self::NUMBER_PREFIX, $year, DocumentSequence::next('invoice', $year));
        }
    }

    /** Recompute amount_paid and payment status from recorded payments. */
    public function refreshPaymentStatus(): static
    {
        $paid = (float) $this->payments()->sum('amount');
        $this->amount_paid = round($paid, 2);
        if (in_array($this->status, ['draft', 'cancelled'], true)) {
            return $this;
        }
        if ($paid > 0 && $paid + 0.009 >= (float) $this->total) {
            $this->status = 'paid';
            $this->paid_at ??= now();
        } elseif ($paid > 0) {
            $this->status = 'partially_paid';
            $this->paid_at = null;
        } else {
            $this->status = $this->due_date && $this->due_date->lt(today()) ? 'overdue' : 'issued';
            $this->paid_at = null;
        }

        return $this;
    }

    public function items()
    {
        return $this->hasMany(InvoiceItem::class)->orderBy('sort_order')->orderBy('id');
    }

    public function payments()
    {
        return $this->hasMany(Payment::class)->orderBy('paid_at');
    }

    public function client()
    {
        return $this->belongsTo(Client::class)->withTrashed();
    }

    public function quotation()
    {
        return $this->belongsTo(Quotation::class);
    }

    public function clientProject()
    {
        return $this->belongsTo(ClientProject::class);
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }
}
