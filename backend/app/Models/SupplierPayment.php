<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SupplierPayment extends Model
{
    protected $fillable = ['supplier_invoice_id', 'amount', 'method', 'paid_at', 'reference', 'notes', 'recorded_by'];

    protected $casts = ['amount' => 'decimal:2', 'paid_at' => 'date'];

    public function invoice()
    {
        return $this->belongsTo(SupplierInvoice::class, 'supplier_invoice_id');
    }

    public function recorder()
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }
}
