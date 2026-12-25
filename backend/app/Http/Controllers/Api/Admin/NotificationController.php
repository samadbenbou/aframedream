<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Services\PlanningNotifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class NotificationController extends Controller
{
    public function index(Request $request, PlanningNotifier $planning): JsonResponse
    {
        $user = $request->user();
        $planning->remind($user);
        $planning->remindEveryone();
        $items = $user->notifications()->when($request->boolean('unread'), fn ($q) => $q->whereNull('read_at'))
            ->latest()->limit(min(100, (int) $request->query('limit', 30)))->get()
            ->map(fn ($n) => [
                'id' => $n->id,
                'type' => class_basename($n->type),
                'data' => $n->data,
                'read_at' => $n->read_at?->toIso8601String(),
                'created_at' => $n->created_at?->toIso8601String(),
            ]);

        return response()->json(['data' => $items, 'meta' => ['unread' => $user->unreadNotifications()->count()]]);
    }

    public function read(Request $request, string $id): JsonResponse
    {
        $request->user()->notifications()->where('id', $id)->firstOrFail()->markAsRead();

        return response()->json(['data' => ['ok' => true], 'meta' => ['unread' => $request->user()->unreadNotifications()->count()]]);
    }

    public function readAll(Request $request): JsonResponse
    {
        $request->user()->unreadNotifications()->update(['read_at' => now()]);

        return response()->json(['data' => ['ok' => true], 'meta' => ['unread' => 0]]);
    }
}
