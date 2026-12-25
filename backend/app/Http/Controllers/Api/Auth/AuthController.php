<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Http\Resources\Auth\UserResource;
use App\Services\ProfilePhoto;
use App\Services\StaffAccessService;
use App\Support\Locales;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

/** Sanctum SPA (session cookie) authentication for the admin dashboard. */
class AuthController extends Controller
{
    public function login(LoginRequest $request): JsonResponse
    {
        $locale = $request->attributes->get('locale', 'fr');
        abort_unless($request->hasSession(), 400, 'Stateful session required: call /sanctum/csrf-cookie from the dashboard origin first.');

        $credentials = ['email' => mb_strtolower(trim($request->input('email'))), 'password' => $request->input('password')];
        if (! Auth::guard('web')->attempt($credentials, $request->boolean('remember'))) {
            throw ValidationException::withMessages(['email' => __('afd.messages.invalid_credentials', [], $locale)]);
        }

        $user = Auth::guard('web')->user();
        if (! $user->is_active) {
            Auth::guard('web')->logout();
            throw ValidationException::withMessages(['email' => __('afd.messages.account_disabled', [], $locale)]);
        }

        $request->session()->regenerate();
        $user->forceFill(['last_login_at' => now()])->save();

        return response()->json(['data' => (new UserResource($user))->withAbilities()]);
    }

    public function logout(Request $request): JsonResponse
    {
        Auth::guard('web')->logout();
        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return response()->json(['data' => ['ok' => true]]);
    }

    public function me(Request $request): JsonResponse
    {
        return response()->json(['data' => (new UserResource($request->user()))->withAbilities()]);
    }

    public function update(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:40'],
            'job_title' => ['sometimes', 'nullable', 'string', 'max:120'],
            'locale' => ['sometimes', Rule::in(Locales::ALL)],
            'theme' => ['sometimes', Rule::in(['light', 'dark', 'system'])],
            'notify_new_leads' => ['sometimes', 'boolean'],
        ]);
        $request->user()->fill($data)->save();

        return response()->json(['data' => (new UserResource($request->user()->fresh()))->withAbilities()]);
    }

    public function storePhoto(Request $request): JsonResponse
    {
        $request->validate(['photo' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:4096']]);
        ProfilePhoto::set($request->user(), (string) $request->file('photo')->get());

        return response()->json(['data' => (new UserResource($request->user()->fresh()))->withAbilities()]);
    }

    public function destroyPhoto(Request $request): JsonResponse
    {
        ProfilePhoto::remove($request->user());

        return response()->json(['data' => (new UserResource($request->user()->fresh()))->withAbilities()]);
    }

    public function password(Request $request, StaffAccessService $access): JsonResponse
    {
        $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'confirmed', Password::min(10)->letters()->numbers()],
        ]);
        $request->user()->forceFill(['password' => $request->input('password')])->save();
        $access->passwordChanged($request->user(), $request);

        return response()->json(['data' => ['message' => __('afd.messages.password_updated', [], $request->user()->locale)]]);
    }
}
