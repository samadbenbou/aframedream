<?php

namespace App\Models;

use App\Models\Concerns\HasReference;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

/** A construction job for a client (ERP), distinct from the public portfolio Project. */
class ClientProject extends Model
{
    use HasReference, SoftDeletes;

    public const STATUSES = ['planning', 'in_progress', 'on_hold', 'completed', 'cancelled'];

    public const ACTIVE_STATUSES = ['planning', 'in_progress', 'on_hold'];

    protected static string $referencePrefix = 'PRJ';

    protected $fillable = [
        'reference', 'client_id', 'service_id', 'manager_id', 'name', 'location', 'status', 'start_date', 'end_date',
        'budget', 'currency', 'progress', 'description',
    ];

    protected $casts = ['start_date' => 'date', 'end_date' => 'date', 'budget' => 'decimal:2', 'progress' => 'integer'];

    public function client()
    {
        return $this->belongsTo(Client::class);
    }

    public function service()
    {
        return $this->belongsTo(Service::class);
    }

    public function manager()
    {
        return $this->belongsTo(User::class, 'manager_id');
    }

    public function supplierInvoices()
    {
        return $this->hasMany(SupplierInvoice::class);
    }

    public function teamMembers()
    {
        return $this->belongsToMany(TeamMember::class);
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
