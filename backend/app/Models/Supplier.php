<?php

namespace App\Models;

use App\Models\Concerns\HasReference;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Supplier extends Model
{
    use HasReference, SoftDeletes;

    public const CATEGORIES = ['wood', 'materials', 'pool', 'solar', 'plants', 'equipment', 'carpentry', 'metalwork', 'masonry', 'plumbing_electricity', 'subcontractor', 'transport', 'services', 'other'];

    protected static string $referencePrefix = 'FRN';

    protected $fillable = [
        'reference', 'name', 'contact_name', 'category', 'email', 'phone', 'country', 'city', 'address', 'ice', 'tax_id',
        'bank_name', 'bank_rib', 'payment_terms_days', 'notes', 'is_active', 'created_by',
    ];

    protected $casts = ['is_active' => 'boolean', 'payment_terms_days' => 'integer'];

    public function invoices()
    {
        return $this->hasMany(SupplierInvoice::class);
    }
}
