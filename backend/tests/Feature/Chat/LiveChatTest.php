<?php

namespace Tests\Feature\Chat;

use App\Events\Chat\ConversationUpdated;
use App\Events\Chat\MessageSent;
use App\Models\Conversation;
use App\Models\Lead;
use App\Notifications\NewConversationNotification;
use Illuminate\Contracts\Broadcasting\Broadcaster;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Notification;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class LiveChatTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    public function test_full_visitor_and_staff_flow(): void
    {
        Notification::fake();
        $agent = $this->staff('sales');

        $start = $this->postJson('/api/v1/chat/conversations', ['name' => 'Lina', 'email' => 'lina@example.com', 'message' => 'Bonjour, quel délai pour une cabane ?', 'locale' => 'fr'])
            ->assertCreated()->json('data');
        $token = $start['token'];
        $this->assertGreaterThanOrEqual(40, strlen($token));
        $this->assertCount(2, $start['messages']); // system welcome + visitor message
        Notification::assertSentTo($agent, NewConversationNotification::class);

        $conversation = Conversation::firstOrFail();
        $this->assertSame(1, $conversation->unread_for_staff);

        $this->postJson("/api/v1/chat/conversations/$token/messages", ['body' => 'Je suis à Essaouira.'])->assertCreated();
        $this->assertSame(2, $conversation->fresh()->unread_for_staff);

        // staff side
        $this->actingAs($agent);
        $list = $this->getJson('/api/v1/admin/conversations')->assertOk();
        $list->assertJsonPath('meta.unread_total', 1)->assertJsonPath('meta.unread_messages', 2);
        $this->assertStringNotContainsString($token, $list->getContent(), 'token never leaks to admin API');

        $this->postJson("/api/v1/admin/conversations/{$conversation->id}/messages", ['body' => 'Bonjour Lina, comptez 4 à 6 mois.'])->assertCreated();
        $fresh = $conversation->fresh();
        $this->assertSame(0, $fresh->unread_for_staff);
        $this->assertSame(1, $fresh->unread_for_visitor);
        $this->assertSame($agent->id, $fresh->assigned_to);

        // visitor reads the reply
        $this->app['auth']->forgetGuards();
        $show = $this->getJson("/api/v1/chat/conversations/$token")->assertOk()->json('data');
        $this->assertSame('Bonjour Lina, comptez 4 à 6 mois.', collect($show['messages'])->last()['body']);
        $this->postJson("/api/v1/chat/conversations/$token/read")->assertOk();
        $this->assertSame(0, $conversation->fresh()->unread_for_visitor);

        // staff converts the chat into a lead, then closes it
        $this->actingAs($agent);
        $this->postJson("/api/v1/admin/conversations/{$conversation->id}/lead", ['phone' => '+212622334455'])->assertCreated();
        $lead = Lead::firstOrFail();
        $this->assertSame('chat', $lead->source);
        $this->assertSame('lina@example.com', $lead->email);
        $this->assertSame($lead->id, $conversation->fresh()->lead_id);

        $this->putJson("/api/v1/admin/conversations/{$conversation->id}", ['status' => 'closed'])->assertOk()->assertJsonPath('data.status', 'closed');

        // a new visitor message reopens it
        $this->app['auth']->forgetGuards();
        $this->postJson("/api/v1/chat/conversations/$token/messages", ['body' => 'Encore une question'])->assertCreated();
        $this->assertSame('open', $conversation->fresh()->status);
    }

    public function test_events_broadcast_on_the_expected_channels(): void
    {
        Event::fake([MessageSent::class, ConversationUpdated::class]);
        $token = $this->postJson('/api/v1/chat/conversations', ['message' => 'Salam'])->json('data.token');

        Event::assertDispatched(MessageSent::class, function (MessageSent $e) use ($token) {
            $names = array_map(fn ($c) => $c->name, $e->broadcastOn());

            return in_array('chat.'.$token, $names, true) && in_array('private-admin.chat', $names, true) && $e->broadcastAs() === 'message.sent';
        });
        Event::assertDispatched(ConversationUpdated::class, fn (ConversationUpdated $e) => $e->broadcastAs() === 'conversation.updated');
    }

    public function test_unknown_tokens_honeypot_and_validation(): void
    {
        $this->getJson('/api/v1/chat/conversations/'.str_repeat('x', 48))->assertNotFound();
        $this->postJson('/api/v1/chat/conversations', ['message' => ''])->assertStatus(422);
        $this->postJson('/api/v1/chat/conversations', ['message' => 'buy now', 'website' => 'spam'])->assertCreated();
        $this->assertSame(0, Conversation::count());
    }

    public function test_admin_chat_channel_requires_chat_ability(): void
    {
        $channels = $this->app->make(Broadcaster::class)->getChannels();
        $callback = $channels['admin.chat'];
        $this->assertTrue((bool) $callback($this->staff('sales')));
        $this->assertFalse((bool) $callback($this->staff('editor')));
    }
}
