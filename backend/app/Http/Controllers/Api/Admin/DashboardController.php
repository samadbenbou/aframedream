<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Chat\ConversationResource;
use App\Http\Resources\Crm\LeadResource;
use App\Services\DashboardService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    public function show(Request $request, DashboardService $dashboard): JsonResponse
    {
        $data = $dashboard->build((int) $request->query('months', 12), $request->user()->locale ?: 'fr');
        $user = $request->user();
        $data['recent_leads'] = $user->hasAbility('crm.view') ? LeadResource::collection($data['recent_leads'])->resolve($request) : [];
        $data['recent_conversations'] = $user->hasAbility('chat.use') ? ConversationResource::collection($data['recent_conversations'])->resolve($request) : [];

        return response()->json(['data' => $data]);
    }
}
