<?php

namespace Tests\Feature\Support;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class StaffMessageTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    private const URL = '/api/v1/admin/staff-threads';

    private function unread(): int
    {
        return $this->getJson('/api/v1/admin/badges')->assertOk()->json('data.messages');
    }

    public function test_two_people_share_one_conversation_and_read_it(): void
    {
        [$a, $b] = [$this->staff('sales'), $this->staff('editor')];
        $this->actingAs($a);
        $id = $this->postJson(self::URL, ['user_ids' => [$b->id]])->assertCreated()->assertJsonPath('data.title', $b->name)->json('data.id');
        $this->actingAs($b);
        $this->getJson(self::URL)->assertOk()->assertJsonCount(0, 'data'); // nothing written yet
        $this->postJson(self::URL, ['user_ids' => [$a->id]])->assertCreated()->assertJsonPath('data.id', $id);

        $this->actingAs($a);
        $first = $this->postJson(self::URL."/$id/messages", ['body' => 'Hello'])->assertCreated()->json('data.id');
        $this->postJson(self::URL."/$id/messages", ['body' => 'Are you there?'])->assertCreated();
        $this->assertSame(0, $this->unread());

        $this->actingAs($b);
        $this->assertSame(2, $this->unread());
        $this->getJson(self::URL)->assertJsonPath('data.0.unread', 2)->assertJsonPath('data.0.latest_message.body', 'Are you there?');
        $this->postJson(self::URL."/$id/read", ['message_id' => $first])->assertOk();
        $this->assertSame(1, $this->unread());
        $this->assertSame(['Hello', 'Are you there?'], $this->getJson(self::URL."/$id")->assertOk()->json('data.messages.*.body'));
        $this->deleteJson("/api/v1/admin/staff-messages/$first")->assertNotFound();

        $this->actingAs($a);
        $this->deleteJson("/api/v1/admin/staff-messages/$first")->assertNoContent();
        $this->getJson(self::URL."/$id")->assertJsonPath('data.messages.0.body', null)->assertJsonPath('data.messages.0.deleted', true);
    }

    public function test_nobody_else_reads_a_conversation_not_even_an_administrator(): void
    {
        $this->signIn('sales');
        $id = $this->postJson(self::URL, ['user_ids' => [$this->staff('editor')->id]])->json('data.id');
        $this->postJson(self::URL."/$id/messages", ['body' => 'Private'])->assertCreated();
        $this->signIn('admin');
        $this->getJson(self::URL)->assertJsonCount(0, 'data');
        $this->getJson(self::URL."/$id")->assertNotFound();
        $this->postJson(self::URL."/$id/messages", ['body' => 'Hi'])->assertNotFound();
    }

    public function test_groups_are_managed_by_their_author(): void
    {
        $author = $this->signIn('manager');
        [$b, $c] = [$this->staff('sales'), $this->staff('editor')];
        $id = $this->postJson(self::URL, ['user_ids' => [$b->id], 'name' => 'Essaouira site'])->assertCreated()->assertJsonPath('data.is_group', true)->json('data.id');
        $this->putJson(self::URL."/$id", ['user_ids' => [$b->id, $c->id], 'name' => 'Site'])->assertOk()->assertJsonCount(3, 'data.members');
        $this->actingAs($c);
        $this->putJson(self::URL."/$id", ['user_ids' => [$c->id]])->assertForbidden();
        $this->postJson(self::URL."/$id/leave")->assertNoContent();
        $this->getJson(self::URL."/$id")->assertNotFound();
        $this->actingAs($author);
        $this->postJson(self::URL, ['user_ids' => [$author->id]])->assertUnprocessable();
    }
}
