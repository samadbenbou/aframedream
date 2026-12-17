<?php

namespace App\Models;

use App\Models\Concerns\HasTranslations;
use Illuminate\Database\Eloquent\Model;

class Service extends Model
{
    use HasTranslations;

    protected array $translatable = ['slug', 'title', 'subtitle', 'excerpt', 'body', 'benefits', 'features', 'seo_title', 'seo_description'];

    protected $fillable = [
        'slug', 'title', 'subtitle', 'excerpt', 'body', 'benefits', 'features', 'icon', 'hero_image', 'gallery',
        'seo_title', 'seo_description', 'sort_order', 'is_featured', 'status', 'published_locales',
    ];

    protected $casts = ['gallery' => 'array', 'is_featured' => 'boolean'];

    public function projects()
    {
        return $this->hasMany(Project::class);
    }

    public function faqs()
    {
        return $this->hasMany(Faq::class)->orderBy('sort_order');
    }

    public function leads()
    {
        return $this->hasMany(Lead::class);
    }
}
