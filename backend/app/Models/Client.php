<?php

namespace App\Models;

use App\Models\Concerns\HasReference;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Client extends Model
{
    use HasReference, SoftDeletes;

    protected static string $referencePrefix = 'CL';

    protected $fillable = [
        'reference', 'type', 'name', 'company_name', 'email', 'phone', 'country', 'city', 'address',
        'ice', 'tax_id', 'locale', 'notes', 'source_lead_id', 'created_by',
    ];

    protected $appends = ['display_name'];

    public function getDisplayNameAttribute(): string
    {
        return $this->company_name ?: $this->name;
    }

    public function leads()
    {
        return $this->hasMany(Lead::class);
    }

    public function referrals()
    {
        return $this->hasMany(Referral::class);
    }

    public function projects()
    {
        return $this->hasMany(ClientProject::class);
    }

    public function quotations()
    {
        return $this->hasMany(Quotation::class);
    }

    public function invoices()
    {
        return $this->hasMany(Invoice::class);
    }
}
