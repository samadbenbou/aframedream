<?php

namespace Tests\Feature\Dashboard;

use App\Models\User;
use Database\Factories\LeadFactory;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class UsersSearchNotificationsTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    public function test_user_crud_with_self_and_last_admin_guards(): void
    {
        $me = $this->signIn('admin');
        $id = $this->postJson('/api/v1/admin/users', ['name' => 'Sara', 'email' => 'sara@aframedream.ma', 'password' => 'Welcome2027', 'role' => 'sales', 'locale' => 'fr'])
            ->assertCreated()->assertJsonMissingPath('data.password')->json('data.id');
        $this->postJson('/api/v1/admin/users', ['name' => 'Dup', 'email' => 'sara@aframedream.ma', 'password' => 'Welcome2027', 'role' => 'sales'])->assertStatus(422);
        $this->postJson('/api/v1/admin/users', ['name' => 'Weak', 'email' => 'w@aframedream.ma', 'password' => 'abc', 'role' => 'sales'])->assertStatus(422);

        $this->putJson("/api/v1/admin/users/$id", ['role' => 'manager'])->assertOk()->assertJsonPath('data.role', 'manager');
        $this->putJson("/api/v1/admin/users/{$me->id}", ['role' => 'sales'])->assertStatus(422);
        $this->putJson("/api/v1/admin/users/{$me->id}", ['is_active' => false])->assertStatus(422);
        $this->deleteJson("/api/v1/admin/users/{$me->id}")->assertStatus(422);
        $this->deleteJson("/api/v1/admin/users/$id")->assertNoContent();
        $this->assertNull(User::find($id));
    }

    public function test_another_admin_can_be_demoted_while_one_active_admin_remains(): void
    {
        $other = $this->staff('admin');
        $me = $this->signIn('admin');
        $this->putJson("/api/v1/admin/users/{$other->id}", ['role' => 'editor'])->assertOk()->assertJsonPath('data.role', 'editor');
        $this->assertSame(1, User::where('role', 'admin')->where('is_active', true)->count());
        $this->assertSame($me->id, User::where('role', 'admin')->value('id'));
    }

    public function test_search_is_scoped_by_ability(): void
    {
        LeadFactory::new()->create(['full_name' => 'Rachid Benjelloun', 'email' => 'rachid@example.com']);
        $this->signIn('sales');
        $this->getJson('/api/v1/admin/search?q=benjell')->assertOk()->assertJsonPath('data.leads.0.title', 'Rachid Benjelloun');

        $this->signIn('editor');
        $res = $this->getJson('/api/v1/admin/search?q=benjell')->assertOk();
        $this->assertStringNotContainsString('Rachid', $res->getContent());
    }

    public function test_notifications_list_and_read(): void
    {
        $user = $this->signIn('sales');
        $user->notifications()->create(['id' => (string) Str::uuid(), 'type' => 'App\\Notifications\\NewLeadNotification', 'data' => ['kind' => 'lead', 'title' => 'Nouveau lead']]);
        $user->notifications()->create(['id' => $id = (string) Str::uuid(), 'type' => 'App\\Notifications\\NewLeadNotification', 'data' => ['kind' => 'lead', 'title' => 'Autre lead']]);

        $this->getJson('/api/v1/admin/notifications')->assertOk()->assertJsonPath('meta.unread', 2)->assertJsonCount(2, 'data');
        $this->postJson("/api/v1/admin/notifications/$id/read")->assertOk();
        $this->getJson('/api/v1/admin/notifications')->assertJsonPath('meta.unread', 1);
        $this->postJson('/api/v1/admin/notifications/read-all')->assertOk();
        $this->getJson('/api/v1/admin/notifications')->assertJsonPath('meta.unread', 0);
    }
}
