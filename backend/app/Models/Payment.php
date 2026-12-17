<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Payment extends Model
{
    public const METHODS = ['bank_transfer', 'cash', 'cheque', 'card', 'other'];

    protected $fillable = ['invoice_id', 'amount', 'method', 'paid_at', 'reference', 'notes', 'recorded_by'];

    protected $casts = ['amount' => 'decimal:2', 'paid_at' => 'date'];

    public function invoice()
    {
        return $this->belongsTo(Invoice::class);
    }

    public function recorder()
    {
        return $this->belongsTo(User::class, 'recorded_by');
    }
}
