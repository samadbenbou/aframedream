<?php

namespace App\Models;

use App\Models\Concerns\HasTranslations;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;

class BlogPost extends Model
{
    use HasTranslations;

    protected array $translatable = ['slug', 'title', 'excerpt', 'body', 'seo_title', 'seo_description'];

    protected $fillable = [
        'blog_category_id', 'author_id', 'slug', 'title', 'excerpt', 'body', 'cover_image',
        'seo_title', 'seo_description', 'reading_minutes', 'status', 'published_locales', 'published_at',
    ];

    protected $casts = ['published_at' => 'datetime'];

    public function category()
    {
        return $this->belongsTo(BlogCategory::class, 'blog_category_id');
    }

    public function author()
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    /** Published in locale AND publication date reached. */
    public function scopeVisibleIn(Builder $query, string $locale): Builder
    {
        return $query->publishedIn($locale)->where(fn ($q) => $q->whereNull('published_at')->orWhere('published_at', '<=', now()));
    }
}
