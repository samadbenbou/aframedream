<?php

namespace App\Models;

use App\Models\Concerns\HasTranslations;
use Illuminate\Database\Eloquent\Model;

class GalleryItem extends Model
{
    use HasTranslations;

    public const CATEGORIES = ['exterior', 'interior', 'structure', 'nature', 'pools', 'landscaping', 'construction'];

    protected array $translatable = ['caption', 'alt'];

    protected $fillable = ['collection', 'category', 'type', 'path', 'video_url', 'caption', 'alt', 'sort_order', 'is_active'];

    protected $casts = ['is_active' => 'boolean'];
}
