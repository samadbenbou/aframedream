<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\UserRequest;
use App\Http\Resources\Auth\UserResource;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpFoundation\Response;

class UserController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $q = User::query()->orderByDesc('is_active')->orderBy('name');
        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
            $q->where(fn ($w) => $w->where('name', 'like', $like)->orWhere('email', 'like', $like));
        }
        if ($role = $request->query('role')) {
            $q->where('role', $role);
        }

        return UserResource::collection($q->paginate(min(100, max(5, (int) $request->query('per_page', 50))))->withQueryString());
    }

    public function store(UserRequest $request): JsonResponse
    {
        $data = $request->validated();
        $data['email'] = mb_strtolower($data['email']);
        $user = User::create($data + ['is_active' => true]);

        return (new UserResource($user))->response()->setStatusCode(201);
    }

    public function update(UserRequest $request, User $user): UserResource|JsonResponse
    {
        $data = $request->validated();
        $l = $request->user()->locale ?: 'fr';
        if (array_key_exists('password', $data) && ! $data['password']) {
            unset($data['password']);
        }
        if (isset($data['email'])) {
            $data['email'] = mb_strtolower($data['email']);
        }
        $isSelf = $user->is($request->user());
        $demoting = (isset($data['role']) && $data['role'] !== 'admin') || (array_key_exists('is_active', $data) && ! $data['is_active']);
        if ($isSelf && $demoting) {
            return response()->json(['message' => __('afd.messages.cannot_demote_self', [], $l)], 422);
        }
        if ($user->role === 'admin' && $demoting && $this->activeAdmins() <= 1) {
            return response()->json(['message' => __('afd.messages.last_admin', [], $l)], 422);
        }
        $user->fill($data)->save();

        return new UserResource($user->fresh());
    }

    public function destroy(Request $request, User $user): Response
    {
        $l = $request->user()->locale ?: 'fr';
        if ($user->is($request->user())) {
            return response()->json(['message' => __('afd.messages.cannot_delete_self', [], $l)], 422);
        }
        if ($user->role === 'admin' && $user->is_active && $this->activeAdmins() <= 1) {
            return response()->json(['message' => __('afd.messages.last_admin', [], $l)], 422);
        }
        $user->tokens()->delete();
        $user->delete();

        return response()->noContent();
    }

    private function activeAdmins(): int
    {
        return User::query()->where('role', 'admin')->where('is_active', true)->count();
    }
}
