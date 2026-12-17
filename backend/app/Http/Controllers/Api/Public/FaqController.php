<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Resources\Public\FaqResource;
use App\Models\Faq;
use App\Support\Cms\PublicResponse;
use Illuminate\Http\Request;

class FaqController extends PublicController
{
    public function index(Request $request)
    {
        $request->validate([
            'context' => ['nullable', 'in:'.implode(',', Faq::CONTEXTS)],
            'service_id' => ['nullable', 'integer'],
        ]);
        $locale = $this->locale($request);
        $preview = $this->preview($request);

        $faqs = Faq::query()
            ->when(! $preview, fn ($q) => $q->publishedIn($locale))
            ->when($request->filled('context'), fn ($q) => $q->where('context', $request->query('context')))
            ->when($request->filled('service_id'), fn ($q) => $q->where('service_id', (int) $request->query('service_id')))
            ->orderBy('sort_order')->orderBy('id')->get();

        return PublicResponse::json(['data' => FaqResource::collection($faqs)->resolve($request)], $preview);
    }
}
