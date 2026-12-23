<?php

namespace Tests\Feature\Auth;

use App\Mail\StaffAccessMail;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Routing\Middleware\ThrottleRequests;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Testing\TestResponse;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

/** Invitations, forgotten passwords, and what a password change does to other devices. */
class StaffAccessTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Mail::fake();
        $this->withoutMiddleware(ThrottleRequests::class);
        $this->withHeaders(['Origin' => 'http://localhost:5173', 'Referer' => 'http://localhost:5173/admin', 'Accept' => 'application/json']);
    }

    /** @return array<string, string> */
    private function linkParts(string $url): array
    {
        $this->assertStringContainsString('/admin/reset-password#', $url);
        parse_str((string) parse_url($url, PHP_URL_FRAGMENT), $parts);

        return $parts;
    }

    private function choosePassword(array $link, string $password = 'MyOwnPass2026'): TestResponse
    {
        return $this->postJson('/api/v1/auth/reset-password', $link + ['password' => $password, 'password_confirmation' => $password]);
    }

    private function resetLinkFor(string $email): array
    {
        $this->postJson('/api/v1/auth/forgot-password', ['email' => $email])->assertOk();

        return $this->linkParts(Mail::queued(StaffAccessMail::class)->last()->url);
    }

    public function test_an_invited_person_chooses_their_password_and_signs_in(): void
    {
        $this->signIn();
        $response = $this->postJson('/api/v1/admin/users', ['name' => 'Salma', 'email' => 'Salma@aframedream.ma', 'role' => 'sales', 'locale' => 'ar'])
            ->assertCreated()->assertJsonPath('access_link.emailed', true);

        Mail::assertQueued(StaffAccessMail::class, fn (StaffAccessMail $m) => $m->invitation && $m->locale === 'ar' && $m->hasTo('salma@aframedream.ma'));
        $this->flushSession();
        $this->app['auth']->forgetGuards();
        $link = $this->linkParts($response->json('access_link.url'));
        $this->choosePassword($link)->assertOk();
        $this->postJson('/api/v1/auth/login', ['email' => 'salma@aframedream.ma', 'password' => 'MyOwnPass2026'])
            ->assertOk()->assertJsonPath('data.role', 'sales');

        $this->choosePassword($link, 'Another12345')->assertStatus(422)->assertJsonValidationErrors('token');
    }

    public function test_an_administrator_can_still_set_the_password_directly(): void
    {
        $this->signIn();
        $this->postJson('/api/v1/admin/users', ['name' => 'Omar', 'email' => 'omar@aframedream.ma', 'role' => 'editor', 'password' => 'Secret12345'])
            ->assertCreated()->assertJsonPath('access_link', null);
        Mail::assertNothingQueued();
    }

    public function test_the_link_is_returned_when_email_is_not_configured(): void
    {
        config(['mail.default' => 'smtp', 'mail.mailers.smtp.host' => '']);
        $this->signIn();
        $user = $this->staff('sales');
        $url = $this->postJson("/api/v1/admin/users/{$user->id}/access-link")->assertOk()->assertJsonPath('data.emailed', false)->json('data.url');
        $this->choosePassword($this->linkParts($url))->assertOk();
    }

    public function test_only_administrators_can_create_access_links_and_only_for_active_accounts(): void
    {
        $user = $this->staff('sales');
        $off = $this->staff('sales', ['is_active' => false]);
        $this->postJson("/api/v1/admin/users/{$user->id}/access-link")->assertUnauthorized();
        $this->signIn('manager');
        $this->postJson("/api/v1/admin/users/{$user->id}/access-link")->assertForbidden();
        $this->signIn();
        $this->postJson("/api/v1/admin/users/{$off->id}/access-link")->assertStatus(422);
    }

    public function test_forgot_password_answers_the_same_for_unknown_and_disabled_accounts(): void
    {
        $this->staff('sales', ['email' => 'known@aframedream.ma']);
        $this->staff('sales', ['email' => 'off@aframedream.ma', 'is_active' => false]);

        $answers = collect(['known@aframedream.ma', 'off@aframedream.ma', 'nobody@aframedream.ma'])
            ->map(fn ($email) => $this->postJson('/api/v1/auth/forgot-password', ['email' => $email])->assertOk()->json());
        $this->assertCount(1, $answers->unique());
        Mail::assertQueuedCount(1);
    }

    public function test_a_reset_link_changes_the_password_once_and_expires_after_an_hour(): void
    {
        $user = $this->staff('sales', ['email' => 'known@aframedream.ma']);
        $link = $this->resetLinkFor('KNOWN@aframedream.ma');
        $this->choosePassword(['token' => 'wrong'] + $link)->assertStatus(422)->assertJsonValidationErrors('token');
        $this->choosePassword($link, 'short1')->assertStatus(422)->assertJsonValidationErrors('password');
        $this->choosePassword($link)->assertOk();
        $this->assertTrue(Hash::check('MyOwnPass2026', $user->fresh()->password));
        $this->choosePassword($link)->assertStatus(422);

        $late = $this->resetLinkFor('known@aframedream.ma');
        $this->travel(61)->minutes();
        $this->choosePassword($late)->assertStatus(422);
    }

    public function test_a_reset_link_does_not_get_the_longer_life_of_an_invitation(): void
    {
        $this->staff('sales', ['email' => 'known@aframedream.ma']);
        $link = $this->resetLinkFor('known@aframedream.ma');
        $this->choosePassword($link + ['invitation' => 1])->assertStatus(422);
    }

    public function test_links_stop_working_when_the_account_changes(): void
    {
        $this->signIn();
        $invite = fn (User $u) => $this->linkParts($this->postJson("/api/v1/admin/users/{$u->id}/access-link")->assertOk()->json('data.url'));

        $disabled = $this->staff('sales');
        $link = $invite($disabled);
        $this->putJson("/api/v1/admin/users/{$disabled->id}", ['is_active' => false])->assertOk();
        $this->choosePassword($link)->assertStatus(422);

        $moved = $this->staff('sales', ['email' => 'old@aframedream.ma']);
        $link = $invite($moved);
        $this->putJson("/api/v1/admin/users/{$moved->id}", ['email' => 'new@aframedream.ma'])->assertOk();
        $this->staff('sales', ['email' => 'old@aframedream.ma']);
        $this->choosePassword($link)->assertStatus(422);

        $deleted = $this->staff('sales', ['email' => 'gone@aframedream.ma']);
        $link = $invite($deleted);
        $this->deleteJson("/api/v1/admin/users/{$deleted->id}")->assertNoContent();
        $this->staff('admin', ['email' => 'gone@aframedream.ma']);
        $this->choosePassword($link)->assertStatus(422);
    }

    public function test_changing_a_password_keeps_this_device_signed_in_and_signs_the_others_out(): void
    {
        $user = $this->staff('admin', ['email' => 'a@aframedream.ma', 'password' => 'Secret12345']);
        $this->postJson('/api/v1/auth/login', ['email' => 'a@aframedream.ma', 'password' => 'Secret12345'])->assertOk();
        $this->getJson('/api/v1/auth/me')->assertOk();
        $remember = $user->fresh()->remember_token;

        // Through the user list, which works on another copy of the same account.
        $this->putJson("/api/v1/admin/users/{$user->id}", ['password' => 'Changed12345'])->assertOk();
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/auth/me')->assertOk();
        $this->assertNotSame($remember, $user->fresh()->remember_token);

        // Changed from another device: this session ends.
        $user->fresh()->forceFill(['password' => 'Elsewhere12345'])->save();
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/v1/auth/me')->assertUnauthorized();
    }

    public function test_messages_follow_the_dashboard_language(): void
    {
        $this->signIn('editor');
        foreach (['fr' => 'Votre rôle ne permet pas cette action.', 'en' => 'Your role does not allow this action.', 'ar' => 'دورك لا يسمح بهذا الإجراء.'] as $locale => $message) {
            $this->withHeader('X-Locale', $locale)->getJson('/api/v1/admin/users')->assertForbidden()->assertJsonPath('message', $message);
        }
    }

    public function test_the_mail_renders_in_every_language(): void
    {
        foreach (['fr', 'en', 'ar', 'es'] as $locale) {
            $user = $this->staff('sales', ['locale' => $locale]);
            foreach ([true, false] as $invitation) {
                $mail = new StaffAccessMail($user, 'https://example.test/admin/reset-password#token=abc', $invitation, now()->addHour());
                $html = $mail->render();
                $this->assertStringContainsString('#token=abc', $html);
                $this->assertStringNotContainsString('afd.mail', $html.$mail->envelope()->subject);
            }
        }
    }
}
