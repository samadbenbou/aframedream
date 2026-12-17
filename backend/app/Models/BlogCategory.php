<?php

namespace App\Models;

use App\Models\Concerns\HasTranslations;
use Illuminate\Database\Eloquent\Model;

class BlogCategory extends Model
{
    use HasTranslations;

    protected array $translatable = ['slug', 'name'];

    protected $fillable = ['slug', 'name', 'sort_order'];

    public function posts()
    {
        return $this->hasMany(BlogPost::class);
    }
}
