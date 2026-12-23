<?php

namespace App\Models;

use App\Models\Concerns\HasReference;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

/** An invoice received from a supplier (money the company owes), distinct from the client Invoice. */
class SupplierInvoice extends Model
{
    use HasReference, SoftDeletes;

    public const STATUSES = ['unpaid', 'partially_paid', 'paid', 'cancelled'];

    public const OPEN_STATUSES = ['unpaid', 'partially_paid'];

    protected static string $referencePrefix = 'ACH';

    protected $fillable = [
        'reference', 'supplier_id', 'client_project_id', 'supplier_number', 'subject', 'currency', 'status', 'issue_date', 'due_date',
        'subtotal', 'tax_total', 'total', 'amount_paid', 'notes', 'attachment_path', 'attachment_name', 'created_by',
    ];

    protected $casts = [
        'issue_date' => 'date', 'due_date' => 'date', 'subtotal' => 'decimal:2', 'tax_total' => 'decimal:2',
        'total' => 'decimal:2', 'amount_paid' => 'decimal:2',
    ];

    public function getBalanceDueAttribute(): string
    {
        return number_format(max(0, (float) $this->total - (float) $this->amount_paid), 2, '.', '');
    }

    public function getIsOverdueAttribute(): bool
    {
        return in_array($this->status, self::OPEN_STATUSES, true) && $this->due_date !== null && $this->due_date->lt(today());
    }

    public function scopeOpen(Builder $query): Builder
    {
        return $query->whereIn('status', self::OPEN_STATUSES);
    }

    public function scopeOverdue(Builder $query): Builder
    {
        return $query->whereIn('status', self::OPEN_STATUSES)->where('due_date', '<', today()->toDateString());
    }

    /** Recompute amount_paid and status from the recorded payments. */
    public function refreshPaymentStatus(): static
    {
        $paid = round((float) $this->payments()->sum('amount'), 2);
        $this->amount_paid = $paid;
        if ($this->status !== 'cancelled') {
            $this->status = $paid <= 0 ? 'unpaid' : ($paid + 0.009 >= (float) $this->total ? 'paid' : 'partially_paid');
        }

        return $this;
    }

    public function supplier()
    {
        return $this->belongsTo(Supplier::class)->withTrashed();
    }

    public function clientProject()
    {
        return $this->belongsTo(ClientProject::class);
    }

    public function creator()
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    public function payments()
    {
        return $this->hasMany(SupplierPayment::class)->orderByDesc('paid_at')->orderByDesc('id');
    }
}
