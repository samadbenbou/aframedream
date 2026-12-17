<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class QuotationItem extends Model
{
    protected $fillable = ['quotation_id', 'description', 'details', 'quantity', 'unit', 'unit_price', 'discount_percent', 'tax_rate', 'line_total', 'sort_order'];

    protected $casts = ['quantity' => 'decimal:3', 'unit_price' => 'decimal:2', 'discount_percent' => 'decimal:2', 'tax_rate' => 'decimal:2', 'line_total' => 'decimal:2'];

    public function quotation()
    {
        return $this->belongsTo(Quotation::class);
    }
}
