<?php

namespace Tests\Feature\Team;

use App\Models\ClientProject;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class TeamMemberTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    public function test_manager_manages_staff_records(): void
    {
        $this->signIn('manager');
        $project = ClientProject::create(['client_id' => $this->client()->id, 'name' => 'Cabane Ourika']);
        $m = $this->postJson('/api/v1/admin/team-members', [
            'full_name' => 'Hassan Amrani', 'job_title' => 'Charpentier', 'department' => 'construction', 'contract_type' => 'daily',
            'pay_amount' => 350, 'pay_period' => 'day', 'hire_date' => '2026-05-01', 'project_ids' => [$project->id],
        ])->assertCreated()->json('data');
        $this->assertSame('EMP-'.now()->year.'-00001', $m['reference']);
        $this->assertSame('active', $m['status']);
        $this->assertSame('Cabane Ourika', $m['projects'][0]['name']);

        $this->putJson("/api/v1/admin/team-members/{$m['id']}", ['status' => 'left', 'project_ids' => []])->assertOk()
            ->assertJsonPath('data.status', 'left')->assertJsonCount(0, 'data.projects')->assertJsonPath('data.job_title', 'Charpentier');
        $this->getJson('/api/v1/admin/team-members?status=active')->assertJsonCount(0, 'data');
        $this->getJson('/api/v1/admin/team-members?search=hassan')->assertJsonCount(1, 'data');
        $this->deleteJson("/api/v1/admin/team-members/{$m['id']}")->assertNoContent();
    }

    public function test_a_login_account_links_to_one_staff_record(): void
    {
        $this->signIn('admin');
        $user = $this->staff('sales');
        $first = $this->postJson('/api/v1/admin/team-members', ['full_name' => 'A', 'user_id' => $user->id])->assertCreated()->json('data.id');
        $this->postJson('/api/v1/admin/team-members', ['full_name' => 'B', 'user_id' => $user->id])->assertStatus(422)->assertJsonValidationErrors('user_id');
        $this->deleteJson("/api/v1/admin/team-members/$first")->assertNoContent();
        $this->postJson('/api/v1/admin/team-members', ['full_name' => 'B', 'user_id' => $user->id])->assertCreated();
    }

    public function test_accountant_reads_but_cannot_change_and_search_is_scoped(): void
    {
        $this->signIn('manager');
        $id = $this->postJson('/api/v1/admin/team-members', ['full_name' => 'Hassan Amrani'])->assertCreated()->json('data.id');

        $this->signIn('accountant');
        $this->getJson('/api/v1/admin/team-members')->assertOk()->assertJsonCount(1, 'data');
        $this->putJson("/api/v1/admin/team-members/$id", ['pay_amount' => 1])->assertForbidden();
        $this->getJson('/api/v1/admin/search?q=hassan')->assertJsonCount(1, 'data.team');

        $this->signIn('sales');
        $this->getJson('/api/v1/admin/search?q=hassan')->assertJsonCount(0, 'data.team');
    }
}
