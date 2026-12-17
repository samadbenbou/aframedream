<?php

namespace App\Http\Resources\Crm;

use App\Models\GuideDownload;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin GuideDownload */
class GuideDownloadResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'locale' => $this->locale,
            'expires_at' => $this->expires_at?->toIso8601String(),
            'download_count' => $this->download_count,
            'first_downloaded_at' => $this->first_downloaded_at?->toIso8601String(),
            'last_downloaded_at' => $this->last_downloaded_at?->toIso8601String(),
            'emailed' => (bool) $this->emailed,
            'created_at' => $this->created_at?->toIso8601String(),
            'guide' => $this->whenLoaded('guide', fn () => $this->guide ? ['id' => $this->guide->id, 'title' => $this->guide->title, 'version' => $this->guide->version] : null),
        ];
    }
}
