<?php

namespace App\Services;

use App\Mail\StaffAccessMail;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Throwable;

/** Links that let staff choose their own password, and what happens to open sessions when a password changes. */
class StaffAccessService
{
    public const RESET = 'users';

    public const INVITATION = 'invitations';

    /**
     * Create a personal link an administrator can send. The previous link stops working.
     *
     * @return array{url: string, expires_at: string, emailed: bool}
     */
    public function invite(User $user): array
    {
        $url = $this->url($user, Password::broker(self::INVITATION)->createToken($user), self::INVITATION);

        return [
            'url' => $url,
            'expires_at' => now()->addMinutes($this->lifetime(self::INVITATION))->toIso8601String(),
            'emailed' => $this->mail($user, $url, self::INVITATION),
        ];
    }

    /** "Forgot password": does nothing, silently, when no active account has this address. */
    public function sendResetLink(string $email): void
    {
        Password::broker(self::RESET)->sendResetLink(
            ['email' => mb_strtolower(trim($email)), 'is_active' => true],
            function (User $user, string $token): void {
                $this->mail($user, $this->url($user, $token, self::RESET), self::RESET);
            },
        );
    }

    /** Returns false when the link is wrong, expired, already used or belongs to a disabled account. */
    public function resetPassword(string $broker, string $email, string $token, string $password): bool
    {
        $status = Password::broker($broker)->reset(
            ['email' => mb_strtolower(trim($email)), 'is_active' => true, 'token' => $token, 'password' => $password],
            function (User $user, string $password): void {
                $user->forceFill(['password' => $password])->save();
                $this->passwordChanged($user);
            },
        );

        return $status === Password::PASSWORD_RESET;
    }

    /**
     * Other devices must sign in again: Sanctum ends their sessions because the password hash changed,
     * and a new remember token cancels "keep me signed in". The device making the change stays signed in.
     */
    public function passwordChanged(User $user, ?Request $request = null): void
    {
        $this->revokeLinks($user);
        $user->tokens()->delete();
        $user->forceFill(['remember_token' => Str::random(60)])->save();

        if (! $request?->hasSession() || ! $user->is($request->user())) {
            return;
        }
        // The signed-in instance may be another copy; Sanctum stores its password hash in the session after the request.
        $request->user()->setRawAttributes($user->getAttributes(), sync: true);
        $guard = Auth::guard('web');
        if ($request->cookies->has($guard->getRecallerName())) {
            $guard->login($request->user(), remember: true);
        }
    }

    /** Cancel pending links. They are stored by e-mail address, so call this before the address changes. */
    public function revokeLinks(User $user): void
    {
        foreach ([self::RESET, self::INVITATION] as $broker) {
            Password::broker($broker)->deleteToken($user);
        }
    }

    private function url(User $user, string $token, string $broker): string
    {
        // In the fragment, so that the token never reaches server logs or a Referer header.
        return rtrim((string) config('site.frontend_url'), '/').'/admin/reset-password#'.http_build_query(array_filter([
            'email' => $user->email,
            'token' => $token,
            'lang' => $user->locale,
            'invitation' => $broker === self::INVITATION ? 1 : null,
        ]));
    }

    private function mail(User $user, string $url, string $broker): bool
    {
        $mailer = config('mail.default');
        if ($mailer === 'log' || ($mailer === 'smtp' && ! config('mail.mailers.smtp.host'))) {
            return false;
        }
        try {
            Mail::to($user->email, $user->name)->send(
                new StaffAccessMail($user, $url, $broker === self::INVITATION, now()->addMinutes($this->lifetime($broker))),
            );

            return true;
        } catch (Throwable $e) {
            report($e);

            return false;
        }
    }

    private function lifetime(string $broker): int
    {
        return (int) config("auth.passwords.$broker.expire");
    }
}
