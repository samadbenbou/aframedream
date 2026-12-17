<?php

namespace App\Http\Resources\Cms;

use App\Support\Cms\ImageUrl;
use App\Support\Cms\Translatable;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Str;

/**
 * Admin CMS representation: raw translatable objects {fr, ar, en, es}, publication fields,
 * `translation_status` and resolved `*_url` companions for image fields.
 */
class CmsResource extends JsonResource
{
    /** Field used for translation_status. */
    protected string $statusField = 'title';

    protected array $imageFields = ['hero_image', 'cover_image', 'path'];

    public function toArray(Request $request): array
    {
        $data = $this->resource->attributesToArray();
        foreach ($this->imageFields as $field) {
            if (array_key_exists($field, $data)) {
                $data[$field.'_url'] = ImageUrl::make($data[$field]);
            }
        }
        if (array_key_exists('gallery', $data) && is_array($data['gallery'])) {
            $data['gallery'] = array_map(function ($img) {
                $img = is_array($img) ? $img : ['path' => $img];
                $img['url'] = ImageUrl::make($img['path'] ?? $img['url'] ?? null);

                return $img;
            }, $data['gallery']);
        }
        if (method_exists($this->resource, 'getTranslatableAttributes') && in_array($this->statusField, $this->resource->getTranslatableAttributes(), true)) {
            $data['translation_status'] = Translatable::status($this->resource, $this->statusField);
        }
        foreach ($this->resource->getRelations() as $name => $relation) {
            $data[Str::snake($name)] = $relation?->toArray();
        }

        return $data;
    }
}
