<?php

namespace Tests\Feature\Planning;

use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class TaskTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    private const URL = '/api/v1/admin/tasks';

    /** @return array<string> titles of the notifications of a person, oldest first */
    private function told(User $user): array
    {
        return $user->notifications()->oldest()->get()->pluck('data.title')->all();
    }

    public function test_a_task_is_assigned_moved_forward_and_finished(): void
    {
        $author = $this->signIn('sales');
        $worker = $this->staff('editor', ['locale' => 'en']);
        $client = $this->client();
        $id = $this->postJson(self::URL, [
            'title' => 'Prepare the <b>quote</b>', 'priority' => 'high', 'due_date' => '2027-01-15', 'assigned_to' => $worker->id, 'client_id' => $client->id,
        ])->assertCreated()->assertJsonPath('data.title', 'Prepare the quote')->assertJsonPath('data.status', 'todo')
            ->assertJsonPath('data.client.id', $client->id)->json('data.id');
        $this->assertSame(['New task: Prepare the quote'], $this->told($worker));

        $this->actingAs($worker);
        $this->getJson(self::URL.'?assigned_to=me')->assertOk()->assertJsonPath('meta.total', 1)->assertJsonMissingPath('data.0.client');
        $this->putJson(self::URL."/$id", ['title' => 'Something else'])->assertForbidden();
        $this->deleteJson(self::URL."/$id")->assertForbidden();
        $this->putJson(self::URL."/$id", ['status' => 'done'])->assertOk()->assertJsonPath('data.status', 'done');
        $this->assertNotNull(Task::find($id)->completed_at);
        $this->assertCount(1, $this->told($author));

        $this->putJson(self::URL."/$id", ['status' => 'todo'])->assertOk()->assertJsonPath('data.completed_at', null);
    }

    public function test_people_see_their_own_tasks_and_managers_see_all(): void
    {
        $task = Task::create(['title' => 'Secret', 'created_by' => $this->staff('sales')->id]);
        $this->signIn('marketing');
        $this->getJson(self::URL)->assertOk()->assertJsonPath('meta.total', 0);
        $this->getJson(self::URL.'/'.$task->id)->assertNotFound();
        $this->putJson(self::URL.'/'.$task->id, ['status' => 'done'])->assertNotFound();
        $this->getJson('/api/v1/admin/search?q=Secret')->assertOk()->assertJsonPath('data.tasks', []);

        $this->signIn('manager');
        $this->getJson(self::URL)->assertOk()->assertJsonPath('meta.total', 1);
        $this->putJson(self::URL.'/'.$task->id, ['title' => 'Public'])->assertOk();
        $this->getJson('/api/v1/admin/search?q=Public')->assertOk()->assertJsonPath('data.tasks.0.id', $task->id);
    }

    public function test_someone_without_crm_access_does_not_change_the_link(): void
    {
        $user = $this->signIn('editor');
        $client = $this->client();
        $task = Task::create(['title' => 'A', 'created_by' => $user->id, 'client_id' => $client->id]);
        $this->putJson(self::URL.'/'.$task->id, ['title' => 'B', 'client_id' => null])->assertOk()->assertJsonMissingPath('data.client');
        $this->assertSame($client->id, $task->fresh()->client_id);
    }

    public function test_urgent_and_early_tasks_come_first_and_overdue_is_filtered(): void
    {
        $this->travelTo('2027-01-10 12:00:00');
        $user = $this->signIn('sales');
        foreach ([['No date', null, 'urgent'], ['Later', '2027-02-01', 'normal'], ['Late', '2027-01-09', 'low'], ['Today', '2027-01-10', 'low'], ['Today urgent', '2027-01-10', 'urgent']] as [$t, $d, $p]) {
            Task::create(['title' => $t, 'due_date' => $d, 'priority' => $p, 'created_by' => $user->id]);
        }
        $this->assertSame(['Late', 'Today urgent', 'Today', 'Later', 'No date'], $this->getJson(self::URL.'?status=open')->assertOk()->json('data.*.title'));
        $this->assertSame(['Late'], $this->getJson(self::URL.'?overdue=1')->assertOk()->json('data.*.title'));
        $this->getJson(self::URL.'?overdue=1')->assertJsonPath('data.0.is_overdue', true);
    }

    public function test_the_daily_job_announces_todays_tasks_once(): void
    {
        $this->travelTo('2027-01-10 07:00:00');
        $worker = $this->staff('sales', ['locale' => 'fr']);
        $task = Task::create(['title' => 'Bois', 'due_date' => '2027-01-10', 'assigned_to' => $worker->id]);
        Task::create(['title' => 'Demain', 'due_date' => '2027-01-11', 'assigned_to' => $worker->id]);
        $this->getJson('/api/v1/daily-tasks')->assertOk();
        $this->getJson('/api/v1/daily-tasks')->assertOk();
        $this->assertSame(['Tâche à terminer aujourd’hui : Bois'], $this->told($worker));

        // A new date starts a new announcement.
        $task->refresh()->update(['due_date' => '2027-01-11']);
        $this->assertNull($task->fresh()->due_notified_at);
    }
}
