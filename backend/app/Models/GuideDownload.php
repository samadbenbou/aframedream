<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GuideDownload extends Model
{
    protected $fillable = [
        'lead_id', 'investment_guide_id', 'token_hash', 'locale', 'expires_at', 'download_count',
        'first_downloaded_at', 'last_downloaded_at', 'emailed',
    ];

    protected $hidden = ['token_hash'];

    protected $casts = [
        'expires_at' => 'datetime', 'first_downloaded_at' => 'datetime', 'last_downloaded_at' => 'datetime',
        'emailed' => 'boolean', 'download_count' => 'integer',
    ];

    public function lead()
    {
        return $this->belongsTo(Lead::class);
    }

    public function guide()
    {
        return $this->belongsTo(InvestmentGuide::class, 'investment_guide_id');
    }
}
