<?php

namespace Tests\Feature\Auth;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    private function spa(): static
    {
        return $this->withHeaders(['Origin' => 'http://localhost:5173', 'Referer' => 'http://localhost:5173/admin/login', 'Accept' => 'application/json']);
    }

    public function test_staff_can_log_in_with_a_session_cookie(): void
    {
        $user = $this->staff('sales', ['email' => 'sales@aframedream.ma', 'password' => 'Secret12345']);

        $this->spa()->postJson('/api/v1/auth/login', ['email' => 'SALES@aframedream.ma', 'password' => 'Secret12345'])
            ->assertOk()
            ->assertJsonPath('data.email', 'sales@aframedream.ma')
            ->assertJsonPath('data.role', 'sales')
            ->assertJsonFragment(['crm.view'])
            ->assertJsonMissingPath('data.password');

        $this->assertAuthenticatedAs($user, 'web');
        $this->assertNotNull($user->fresh()->last_login_at);
    }

    public function test_login_works_on_any_domain_that_serves_the_api_but_not_from_other_origins(): void
    {
        $this->staff('admin', ['email' => 'a@aframedream.ma', 'password' => 'Secret12345']);
        $body = ['email' => 'a@aframedream.ma', 'password' => 'Secret12345'];

        $this->withHeaders(['Origin' => 'https://evil.example', 'Referer' => 'https://evil.example/'])
            ->postJson('https://staging.example.com/api/v1/auth/login', $body)->assertStatus(400);
        $this->withHeaders(['Origin' => 'https://staging.example.com', 'Referer' => 'https://staging.example.com/admin/login'])
            ->postJson('https://staging.example.com/api/v1/auth/login', $body)->assertOk();
    }

    public function test_wrong_password_is_rejected_with_a_localized_message(): void
    {
        $this->staff('admin', ['email' => 'a@aframedream.ma', 'password' => 'Secret12345']);

        $this->spa()->withHeader('X-Locale', 'en')->postJson('/api/v1/auth/login', ['email' => 'a@aframedream.ma', 'password' => 'nope'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('email');
        $this->assertGuest('web');
    }

    public function test_inactive_accounts_cannot_log_in(): void
    {
        $this->staff('admin', ['email' => 'off@aframedream.ma', 'password' => 'Secret12345', 'is_active' => false]);

        $this->spa()->postJson('/api/v1/auth/login', ['email' => 'off@aframedream.ma', 'password' => 'Secret12345'])
            ->assertStatus(422)->assertJsonValidationErrors('email');
        $this->assertGuest('web');
    }

    public function test_inactive_user_with_a_live_session_is_blocked_from_admin(): void
    {
        $this->actingAs($this->staff('admin', ['is_active' => false]));
        $this->getJson('/api/v1/admin/meta')->assertForbidden();
    }

    public function test_me_requires_authentication_and_returns_abilities(): void
    {
        $this->getJson('/api/v1/auth/me')->assertUnauthorized();

        $this->signIn('accountant');
        $this->getJson('/api/v1/auth/me')->assertOk()
            ->assertJsonPath('data.role', 'accountant')
            ->assertJsonFragment(['invoices.manage'])
            ->assertJsonMissing(['users.manage']);
    }

    public function test_profile_and_password_update(): void
    {
        $user = $this->signIn('editor', ['password' => 'Secret12345']);

        $this->putJson('/api/v1/auth/me', ['name' => 'Salma B.', 'locale' => 'ar', 'theme' => 'dark'])
            ->assertOk()->assertJsonPath('data.name', 'Salma B.')->assertJsonPath('data.locale', 'ar');

        $this->putJson('/api/v1/auth/password', ['current_password' => 'wrong', 'password' => 'NewSecret123', 'password_confirmation' => 'NewSecret123'])
            ->assertStatus(422)->assertJsonValidationErrors('current_password');
        $this->putJson('/api/v1/auth/password', ['current_password' => 'Secret12345', 'password' => 'short', 'password_confirmation' => 'short'])
            ->assertStatus(422)->assertJsonValidationErrors('password');
        $this->putJson('/api/v1/auth/password', ['current_password' => 'Secret12345', 'password' => 'NewSecret123', 'password_confirmation' => 'NewSecret123'])
            ->assertOk();

        $this->assertTrue(password_verify('NewSecret123', $user->fresh()->password));
    }

    public function test_logout(): void
    {
        $this->signIn();
        $this->postJson('/api/v1/auth/logout')->assertOk();
        $this->assertGuest('web');
    }
}
