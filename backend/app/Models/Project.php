<?php

namespace App\Models;

use App\Models\Concerns\HasTranslations;
use Illuminate\Database\Eloquent\Model;

/** Public portfolio project (CMS). For client construction jobs see ClientProject. */
class Project extends Model
{
    use HasTranslations;

    protected array $translatable = ['slug', 'title', 'summary', 'body', 'location', 'facts', 'seo_title', 'seo_description'];

    protected $fillable = [
        'service_id', 'slug', 'title', 'summary', 'body', 'location', 'year', 'cover_image', 'gallery', 'facts',
        'seo_title', 'seo_description', 'sort_order', 'is_featured', 'status', 'published_locales',
    ];

    protected $casts = ['gallery' => 'array', 'is_featured' => 'boolean', 'year' => 'integer'];

    public function service()
    {
        return $this->belongsTo(Service::class);
    }
}
