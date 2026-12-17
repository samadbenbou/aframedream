<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/** Investment guide PDF stored on the private `local` disk (storage/app/private/guides). Never exposed by URL. */
class InvestmentGuide extends Model
{
    protected $fillable = ['locale', 'title', 'version', 'file_path', 'original_name', 'size', 'is_active', 'download_count', 'uploaded_by'];

    protected $hidden = ['file_path'];

    protected $casts = ['is_active' => 'boolean', 'size' => 'integer', 'download_count' => 'integer'];

    public function downloads()
    {
        return $this->hasMany(GuideDownload::class);
    }

    public function uploader()
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    /** Active guide for a locale, falling back to fr → en → any active guide. */
    public static function resolveFor(string $locale): ?self
    {
        foreach (array_unique([$locale, 'fr', 'en']) as $l) {
            $guide = static::query()->where('is_active', true)->where('locale', $l)->latest('id')->first();
            if ($guide) {
                return $guide;
            }
        }

        return static::query()->where('is_active', true)->latest('id')->first();
    }
}
