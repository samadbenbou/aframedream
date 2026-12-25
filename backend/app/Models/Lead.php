<?php

namespace App\Models;

use App\Models\Concerns\HasReference;
use App\Services\ReferralService;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Lead extends Model
{
    use HasReference, SoftDeletes;

    public const TYPES = ['client', 'investor'];

    public const SOURCES = [
        'contact_form', 'quote_request', 'meeting_request', 'investment_guide', 'investment_contact',
        'chat', 'phone', 'whatsapp', 'email', 'referral', 'social', 'manual',
    ];

    public const STATUSES = ['new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost'];

    protected static string $referencePrefix = 'LD';

    protected $fillable = [
        'reference', 'type', 'source', 'status', 'full_name', 'email', 'phone', 'country', 'city', 'locale',
        'service_id', 'project_location', 'budget_range', 'investment_interest', 'message', 'preferred_meeting_at',
        'assigned_to', 'client_id', 'consent_at', 'privacy_version', 'ip_hash', 'user_agent', 'page_url', 'utm', 'meta',
        'last_contacted_at',
    ];

    protected $hidden = ['ip_hash'];

    protected $casts = [
        'consent_at' => 'datetime',
        'preferred_meeting_at' => 'datetime',
        'last_contacted_at' => 'datetime',
        'utm' => 'array',
        'meta' => 'array',
    ];

    protected static function booted(): void
    {
        static::updated(fn (self $lead) => $lead->wasChanged('status') && app(ReferralService::class)->follow($lead));
    }

    public function referral()
    {
        return $this->hasOne(Referral::class);
    }

    public function service()
    {
        return $this->belongsTo(Service::class);
    }

    public function assignee()
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function client()
    {
        return $this->belongsTo(Client::class);
    }

    public function activities()
    {
        return $this->hasMany(LeadActivity::class)->latest('occurred_at')->latest('id');
    }

    public function guideDownloads()
    {
        return $this->hasMany(GuideDownload::class);
    }

    public function quotations()
    {
        return $this->hasMany(Quotation::class);
    }

    public function conversations()
    {
        return $this->hasMany(Conversation::class);
    }
}
