<?php

namespace App\Models;

use App\Models\Concerns\HasTranslations;
use Illuminate\Database\Eloquent\Model;

class Faq extends Model
{
    use HasTranslations;

    public const CONTEXTS = ['general', 'investment', 'investment_gulf', 'investment_europe', 'investment_america', 'investment_morocco', 'service'];

    protected array $translatable = ['question', 'answer'];

    protected $fillable = ['context', 'service_id', 'question', 'answer', 'sort_order', 'status', 'published_locales'];

    public function service()
    {
        return $this->belongsTo(Service::class);
    }
}
