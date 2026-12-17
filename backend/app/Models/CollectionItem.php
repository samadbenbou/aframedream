<?php

namespace App\Models;

use App\Models\Concerns\HasTranslations;
use Illuminate\Database\Eloquent\Model;

/**
 * Editorial list items managed in the CMS, grouped by `group`.
 * See config/cms.php ('collections') for the list of groups and the `data` fields each one uses.
 */
class CollectionItem extends Model
{
    use HasTranslations;

    protected array $translatable = ['title', 'body'];

    protected $fillable = ['group', 'title', 'body', 'data', 'sort_order', 'is_active'];

    protected $casts = ['data' => 'array', 'is_active' => 'boolean'];
}
