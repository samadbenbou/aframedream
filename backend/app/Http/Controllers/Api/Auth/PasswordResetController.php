<?php

namespace App\Http\Controllers\Api\Auth;

use App\Http\Controllers\Controller;
use App\Services\StaffAccessService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;

/** Public side of "forgot password" and invitations: staff choose a password from a personal link. */
class PasswordResetController extends Controller
{
    public function __construct(private readonly StaffAccessService $access) {}

    /** The answer is the same whether or not the account exists, so it cannot be used to find accounts. */
    public function forgot(Request $request): JsonResponse
    {
        $data = $request->validate(['email' => ['required', 'string', 'email', 'max:190']]);
        $this->access->sendResetLink($data['email']);

        return response()->json(['data' => ['message' => __('afd.messages.reset_link_sent')]]);
    }

    public function reset(Request $request): JsonResponse
    {
        $data = $request->validate([
            'email' => ['required', 'string', 'email', 'max:190'],
            'token' => ['required', 'string', 'max:255'],
            'invitation' => ['sometimes', 'boolean'],
            'password' => ['required', 'string', 'confirmed', Password::min(10)->letters()->numbers()],
        ]);
        $broker = $request->boolean('invitation') ? StaffAccessService::INVITATION : StaffAccessService::RESET;
        if (! $this->access->resetPassword($broker, $data['email'], $data['token'], $data['password'])) {
            throw ValidationException::withMessages(['token' => __('afd.messages.access_link_invalid')]);
        }

        return response()->json(['data' => ['message' => __('afd.messages.password_updated')]]);
    }
}
