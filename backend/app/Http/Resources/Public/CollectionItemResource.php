<?php

namespace App\Http\Resources\Public;

use App\Support\Cms\ImageUrl;
use Illuminate\Http\Request;

class CollectionItemResource extends LocalizedResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'group' => $this->group,
            'title' => $this->t($request, 'title'),
            'body' => $this->t($request, 'body'),
            'data' => (object) ImageUrl::resolveData($this->data ?? []),
        ];
    }
}
