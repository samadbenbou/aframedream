<?php

namespace App\Http\Resources\Public;

use Illuminate\Http\Request;

class FaqResource extends LocalizedResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'question' => $this->t($request, 'question'),
            'answer' => $this->t($request, 'answer'),
        ];
    }
}
