<?php

namespace App\Http\Controllers\Api\Admin;

use App\Events\Chat\ConversationUpdated;
use App\Events\Chat\MessageSent;
use App\Http\Controllers\Controller;
use App\Http\Requests\Chat\MessageRequest;
use App\Http\Resources\Chat\ChatMessageResource;
use App\Http\Resources\Chat\ConversationResource;
use App\Models\Conversation;
use App\Models\Lead;
use App\Services\Realtime;
use App\Services\Sanitizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/** Staff side of the live chat. */
class ConversationController extends Controller
{
    public function index(Request $request): AnonymousResourceCollection
    {
        $q = Conversation::query()->with(['latestMessage.user', 'assignee']);
        if ($status = $request->query('status')) {
            $q->where('status', $status);
        }
        if ($request->boolean('unread')) {
            $q->where('unread_for_staff', '>', 0);
        }
        if ($request->query('assigned_to') === 'me') {
            $q->where('assigned_to', $request->user()->id);
        }
        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
            $q->where(fn ($w) => $w->where('visitor_name', 'like', $like)->orWhere('visitor_email', 'like', $like)
                ->orWhereHas('messages', fn ($m) => $m->where('body', 'like', $like)));
        }
        $q->orderByDesc('last_message_at')->orderByDesc('id');

        return ConversationResource::collection($q->paginate(min(100, max(5, (int) $request->query('per_page', 30))))->withQueryString())
            ->additional(['meta' => [
                'unread_total' => Conversation::where('status', 'open')->where('unread_for_staff', '>', 0)->count(), // conversations awaiting a reply
                'unread_messages' => (int) Conversation::where('status', 'open')->sum('unread_for_staff'),
            ]]);
    }

    public function show(Conversation $conversation): ConversationResource
    {
        return new ConversationResource($conversation->load(['messages.user', 'assignee', 'latestMessage.user']));
    }

    public function update(Request $request, Conversation $conversation): ConversationResource
    {
        $data = $request->validate([
            'status' => ['sometimes', Rule::in(['open', 'closed'])],
            'assigned_to' => ['sometimes', 'nullable', 'integer', Rule::exists('users', 'id')],
        ]);
        $closing = ($data['status'] ?? null) === 'closed' && $conversation->status !== 'closed';
        $conversation->fill($data)->save();

        if ($closing) {
            $message = $conversation->messages()->create(['sender_type' => 'system', 'body' => __('afd.messages.chat_closed', [], $conversation->locale)]);
            Realtime::dispatch(new MessageSent($conversation, $message));
        }
        Realtime::dispatch(new ConversationUpdated($conversation));

        return new ConversationResource($conversation->fresh(['messages.user', 'assignee', 'latestMessage.user']));
    }

    public function send(MessageRequest $request, Conversation $conversation): JsonResponse
    {
        $body = Sanitizer::text($request->input('body'), 2000, true) ?? '…';
        $message = DB::transaction(function () use ($conversation, $body, $request) {
            $message = $conversation->messages()->create(['sender_type' => 'staff', 'user_id' => $request->user()->id, 'body' => $body]);
            // Replying marks the visitor's messages as read
            $conversation->messages()->where('sender_type', 'visitor')->whereNull('read_at')->update(['read_at' => now()]);
            $conversation->forceFill([
                'status' => 'open',
                'last_message_at' => now(),
                'unread_for_visitor' => $conversation->unread_for_visitor + 1,
                'unread_for_staff' => 0,
                'assigned_to' => $conversation->assigned_to ?? $request->user()->id,
            ])->save();

            return $message->load('user');
        });

        Realtime::dispatch(new MessageSent($conversation, $message));
        Realtime::dispatch(new ConversationUpdated($conversation));

        return (new ChatMessageResource($message))->response()->setStatusCode(201);
    }

    public function markRead(Conversation $conversation): JsonResponse
    {
        $conversation->messages()->where('sender_type', 'visitor')->whereNull('read_at')->update(['read_at' => now()]);
        $conversation->forceFill(['unread_for_staff' => 0])->save();
        Realtime::dispatch(new ConversationUpdated($conversation));

        return response()->json(['data' => ['ok' => true]]);
    }

    /** Create a CRM lead (source: chat) from the conversation. */
    public function createLead(Request $request, Conversation $conversation): JsonResponse
    {
        $data = $request->validate([
            'full_name' => ['nullable', 'string', 'max:120'],
            'email' => [$conversation->visitor_email ? 'nullable' : 'required', 'email', 'max:190'],
            'phone' => ['nullable', 'string', 'max:40'],
            'type' => ['nullable', Rule::in(Lead::TYPES)],
            'service_id' => ['nullable', 'integer', Rule::exists('services', 'id')],
        ]);
        if ($conversation->lead_id && ($existing = Lead::find($conversation->lead_id))) {
            return response()->json(['data' => ['lead_id' => $existing->id, 'reference' => $existing->reference]]);
        }
        $transcript = $conversation->messages()->where('sender_type', 'visitor')->orderBy('id')->limit(10)->pluck('body')->implode("\n");

        $lead = DB::transaction(function () use ($conversation, $data, $transcript, $request) {
            $lead = Lead::create([
                'source' => 'chat',
                'type' => $data['type'] ?? 'client',
                'status' => 'new',
                'full_name' => Sanitizer::text($data['full_name'] ?? null, 120) ?? $conversation->visitor_name ?? '—',
                'email' => Sanitizer::email($data['email'] ?? $conversation->visitor_email),
                'phone' => Sanitizer::phone($data['phone'] ?? $conversation->visitor_phone),
                'locale' => $conversation->locale,
                'service_id' => $data['service_id'] ?? null,
                'message' => mb_substr($transcript, 0, 5000),
                'page_url' => $conversation->page_url,
                'assigned_to' => $request->user()->id,
                'meta' => ['conversation_id' => $conversation->id],
            ]);
            $lead->activities()->create([
                'type' => 'system', 'user_id' => $request->user()->id, 'occurred_at' => now(),
                'body' => 'Lead created from live chat #'.$conversation->id.'.', 'data' => ['conversation_id' => $conversation->id],
            ]);
            $conversation->forceFill(['lead_id' => $lead->id])->save();

            return $lead;
        });

        return response()->json(['data' => ['lead_id' => $lead->id, 'reference' => $lead->reference]], 201);
    }
}
