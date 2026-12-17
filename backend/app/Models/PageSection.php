<?php

namespace App\Models;

use App\Models\Concerns\HasTranslations;
use Illuminate\Database\Eloquent\Model;

class PageSection extends Model
{
    use HasTranslations;

    protected array $translatable = ['content'];

    protected $fillable = ['page', 'key', 'content', 'data', 'sort_order', 'is_active', 'published_locales'];

    protected $casts = ['data' => 'array', 'is_active' => 'boolean'];
}
