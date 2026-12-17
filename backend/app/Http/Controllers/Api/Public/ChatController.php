<?php

namespace App\Http\Controllers\Api\Public;

use App\Events\Chat\ConversationUpdated;
use App\Events\Chat\MessageSent;
use App\Http\Controllers\Controller;
use App\Http\Requests\Chat\MessageRequest;
use App\Http\Requests\Chat\StartConversationRequest;
use App\Http\Resources\Chat\ChatMessageResource;
use App\Http\Resources\Chat\PublicConversationResource;
use App\Models\Conversation;
use App\Models\Setting;
use App\Notifications\NewConversationNotification;
use App\Services\Realtime;
use App\Services\Sanitizer;
use App\Services\StaffDirectory;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Throwable;

/** Visitor side of the live chat. The conversation token is the visitor's only credential. */
class ChatController extends Controller
{
    public function start(StartConversationRequest $request): JsonResponse
    {
        $locale = $request->input('locale') ?: $request->attributes->get('locale', 'fr');
        if (filled($request->input('website'))) {
            return response()->json(['data' => ['token' => Str::random(48), 'conversation' => null, 'messages' => []]], 201);
        }
        $body = Sanitizer::text($request->input('message'), 2000, true) ?? '…';

        $conversation = DB::transaction(function () use ($request, $locale, $body) {
            $conversation = Conversation::create([
                'public_token' => Str::random(48),
                'visitor_name' => Sanitizer::text($request->input('name'), 120),
                'visitor_email' => Sanitizer::email($request->input('email')),
                'visitor_phone' => Sanitizer::phone($request->input('phone')),
                'locale' => $locale,
                'status' => 'open',
                'page_url' => Sanitizer::url($request->input('page_url')),
                'ip_hash' => Sanitizer::ipHash($request->ip()),
                'last_message_at' => now(),
                'unread_for_staff' => 1,
            ]);
            $conversation->messages()->create(['sender_type' => 'system', 'body' => __('afd.messages.chat_welcome', ['phone' => (string) Setting::get('contact.phone_display', '+212 604-537295')], $locale)]);
            $conversation->messages()->create(['sender_type' => 'visitor', 'body' => $body]);

            return $conversation;
        });

        $visitorMessage = $conversation->messages()->reorder()->where('sender_type', 'visitor')->latest('id')->first();
        Realtime::dispatch(new MessageSent($conversation, $visitorMessage));
        Realtime::dispatch(new ConversationUpdated($conversation));
        try {
            $staff = StaffDirectory::withAbility('chat.use');
            if ($staff->isNotEmpty()) {
                Notification::send($staff, new NewConversationNotification($conversation, $body));
            }
        } catch (Throwable $e) {
            report($e);
        }

        return response()->json(['data' => [
            'token' => $conversation->public_token,
            'conversation' => new PublicConversationResource($conversation),
            'messages' => ChatMessageResource::collection($conversation->messages()->with('user')->get()),
        ]], 201);
    }

    public function show(string $token): JsonResponse
    {
        $conversation = $this->find($token);

        return response()->json(['data' => [
            'conversation' => new PublicConversationResource($conversation),
            'messages' => ChatMessageResource::collection($conversation->messages()->reorder()->with('user')->latest('id')->limit(200)->get()->reverse()->values()),
        ]]);
    }

    public function send(MessageRequest $request, string $token): JsonResponse
    {
        $conversation = $this->find($token);
        $body = Sanitizer::text($request->input('body'), 2000, true) ?? '…';

        $message = DB::transaction(function () use ($conversation, $body) {
            $message = $conversation->messages()->create(['sender_type' => 'visitor', 'body' => $body]);
            $conversation->forceFill([
                'status' => 'open',
                'last_message_at' => now(),
                'unread_for_staff' => $conversation->unread_for_staff + 1,
            ])->save();

            return $message;
        });

        Realtime::dispatch(new MessageSent($conversation, $message));
        Realtime::dispatch(new ConversationUpdated($conversation));

        return response()->json(['data' => new ChatMessageResource($message)], 201);
    }

    public function markRead(string $token): JsonResponse
    {
        $conversation = $this->find($token);
        $conversation->messages()->where('sender_type', 'staff')->whereNull('read_at')->update(['read_at' => now()]);
        $conversation->forceFill(['unread_for_visitor' => 0])->save();

        return response()->json(['data' => ['ok' => true]]);
    }

    private function find(string $token): Conversation
    {
        abort_unless(preg_match('/^[A-Za-z0-9]{40,64}$/', $token) === 1, 404);

        return Conversation::query()->where('public_token', $token)->firstOrFail();
    }
}
