<?php

namespace App\Http\Controllers\Api\Public;

use App\Http\Controllers\Controller;
use App\Http\Requests\Leads\StoreLeadRequest;
use App\Services\LeadIntakeService;
use Illuminate\Http\JsonResponse;

class LeadController extends Controller
{
    public function store(StoreLeadRequest $request, LeadIntakeService $intake): JsonResponse
    {
        $locale = $request->input('locale') ?: $request->attributes->get('locale', 'fr');
        $source = (string) $request->input('source', 'contact_form');
        $message = __('afd.messages.lead_thanks.'.(in_array($source, StoreLeadRequest::SOURCES, true) ? $source : 'default'), [], $locale);

        if ($request->isSpam()) {
            // Honeypot filled: pretend success, store nothing.
            return response()->json(['data' => ['reference' => 'LD-'.now()->format('Y').'-'.random_int(10000, 99999), 'message' => $message]], 201);
        }

        [$lead] = $intake->capture($request->validated() + ['locale' => $locale], $request);

        return response()->json(['data' => ['reference' => $lead->reference, 'message' => $message]], 201);
    }
}
