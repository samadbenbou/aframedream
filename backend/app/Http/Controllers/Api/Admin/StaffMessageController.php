<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\StaffMessage;
use App\Models\StaffThread;
use App\Models\Ticket;
use App\Models\User;
use App\Services\Push\PushOutbox;
use App\Services\Sanitizer;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Symfony\Component\HttpFoundation\Response;

/** Private messages between staff. Nobody, whatever the role, opens a conversation they are not a member of. */
class StaffMessageController extends Controller
{
    /** Numbers shown in the menu. */
    public function badges(Request $request): JsonResponse
    {
        $user = $request->user();

        return response()->json(['data' => [
            'messages' => $user->hasAbility('messages.use') ? StaffMessage::unreadBy(StaffMessage::query(), $user)->count() : 0,
            'tickets' => $user->hasAbility('tickets.manage') ? Ticket::query()->where('status', 'open')->count() : 0,
        ]]);
    }

    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $threads = StaffThread::query()->of($user)->withUnread($user)->with(['members.teamMember', 'latestMessage.user'])
            // An empty direct conversation is shown only to the person who opened it.
            ->where(fn ($w) => $w->whereNotNull('last_message_at')->orWhereNull('direct_key')->orWhere('created_by', $user->id))
            ->orderByRaw('COALESCE(last_message_at, created_at) DESC')->limit(200)->get();

        return response()->json(['data' => $threads->map(fn ($t) => $this->thread($t, $user))->all()]);
    }

    public function show(Request $request, StaffThread $staffThread): JsonResponse
    {
        $user = $this->member($request, $staffThread);
        $limit = min(1000, max(20, (int) $request->query('limit', 50)));
        $messages = $staffThread->messages()->with('user')->orderByDesc('created_at')->orderByDesc('id')->limit($limit + 1)->get();

        return response()->json(['data' => $this->thread($this->load($staffThread, $user), $user) + [
            'has_older' => $messages->count() > $limit,
            'messages' => $messages->take($limit)->reverse()->map(fn ($m) => $this->message($m, $user))->values()->all(),
        ]]);
    }

    /** One other person and no name: the conversation of that pair, new or not. Otherwise a group. */
    public function store(Request $request): JsonResponse
    {
        $user = $request->user();
        $data = $request->validate($this->rules() + ['name' => ['nullable', 'string', 'max:120']]);
        $others = array_values(array_diff(array_unique(array_map('intval', $data['user_ids'])), [$user->id]));
        $name = Sanitizer::text($data['name'] ?? null, 120);
        if (! $others) {
            throw ValidationException::withMessages(['user_ids' => __('validation.required', ['attribute' => 'user_ids'])]);
        }
        $key = null;
        if (count($others) === 1 && $name === null) {
            $pair = [$user->id, $others[0]];
            sort($pair);
            $key = implode('-', $pair);
        }
        try {
            $thread = ($key ? StaffThread::query()->where('direct_key', $key)->first() : null) ?? DB::transaction(function () use ($key, $name, $user, $others) {
                $thread = StaffThread::create(['name' => $name, 'direct_key' => $key, 'created_by' => $user->id]);
                $thread->members()->sync([$user->id, ...$others]);

                return $thread;
            });
        } catch (UniqueConstraintViolationException) {
            $thread = StaffThread::query()->where('direct_key', $key)->firstOrFail(); // both people opened it at the same moment
        }

        return response()->json(['data' => $this->thread($this->load($thread, $user), $user)], 201);
    }

    /** Name and members of a group, changed by the person who made it. */
    public function update(Request $request, StaffThread $staffThread): JsonResponse
    {
        $user = $this->member($request, $staffThread);
        abort_if($staffThread->direct_key !== null || $staffThread->created_by !== $user->id, 403);
        $data = $request->validate($this->rules() + ['name' => ['nullable', 'string', 'max:120']]);
        $staffThread->update(['name' => Sanitizer::text($data['name'] ?? null, 120)]);
        $staffThread->members()->sync(array_unique([$user->id, ...array_map('intval', $data['user_ids'])]));

        return response()->json(['data' => $this->thread($this->load($staffThread, $user), $user)]);
    }

    public function leave(Request $request, StaffThread $staffThread): Response
    {
        $user = $this->member($request, $staffThread);
        abort_if($staffThread->direct_key !== null, 403);
        $staffThread->members()->detach($user->id);

        return response()->noContent();
    }

    public function send(Request $request, StaffThread $staffThread, PushOutbox $outbox): JsonResponse
    {
        $user = $this->member($request, $staffThread);
        $body = Sanitizer::text($request->validate(['body' => ['required', 'string', 'max:5000']])['body'], 5000, true);
        abort_if($body === null, 422);
        $message = $staffThread->messages()->create(['user_id' => $user->id, 'body' => $body]);
        DB::table('staff_threads')->where('id', $staffThread->id)->update(['last_message_at' => $message->created_at->format('Y-m-d H:i:s.u')]);
        foreach ($staffThread->members()->where('users.id', '!=', $user->id)->pluck('users.id') as $id) {
            $outbox->add($id, ['title' => $user->name.($staffThread->name ? ' · '.$staffThread->name : ''), 'body' => $body, 'url' => '/admin/messages/'.$staffThread->id, 'tag' => 'thread-'.$staffThread->id]);
        }

        return response()->json(['data' => $this->message($message->setRelation('user', $user), $user)], 201);
    }

    /** Read up to the message named, so that one arriving at the same moment stays unread. */
    public function read(Request $request, StaffThread $staffThread): JsonResponse
    {
        $user = $this->member($request, $staffThread);
        $message = $staffThread->messages()->whereKey($request->validate(['message_id' => ['required', 'integer']])['message_id'])->firstOrFail();
        $at = $message->created_at->format('Y-m-d H:i:s.u');
        DB::table('staff_thread_user')->where('staff_thread_id', $staffThread->id)->where('user_id', $user->id)
            ->where(fn ($w) => $w->whereNull('last_read_at')->orWhere('last_read_at', '<', $at))->update(['last_read_at' => $at]);

        return response()->json(['data' => ['ok' => true]]);
    }

    public function destroyMessage(Request $request, StaffMessage $staffMessage): Response
    {
        abort_unless($staffMessage->user_id === $request->user()->id, 404);
        $staffMessage->update(['body' => null, 'deleted_at' => now()]);

        return response()->noContent();
    }

    private function rules(): array
    {
        return ['user_ids' => ['required', 'array', 'min:1', 'max:100'], 'user_ids.*' => ['integer', Rule::exists('users', 'id')]];
    }

    private function member(Request $request, StaffThread $thread): User
    {
        abort_unless($thread->members()->whereKey($request->user()->id)->exists(), 404);

        return $request->user();
    }

    private function load(StaffThread $thread, User $user): StaffThread
    {
        return StaffThread::query()->withUnread($user)->with(['members.teamMember', 'latestMessage.user'])->findOrFail($thread->id);
    }

    private function thread(StaffThread $t, User $user): array
    {
        $others = $t->members->where('id', '!=', $user->id)->sortBy('name')->values();

        return [
            'id' => $t->id,
            'is_group' => $t->direct_key === null,
            'title' => $t->name ?: ($others->pluck('name')->join(', ') ?: '—'),
            'name' => $t->name,
            'photo_url' => $t->direct_key !== null ? $others->first()?->avatar_url : null,
            'members' => $t->members->map(fn (User $u) => ['id' => $u->id, 'name' => $u->name])->values()->all(),
            'can_edit' => $t->direct_key === null && $t->created_by === $user->id,
            'unread' => (int) $t->unread_count,
            'last_message_at' => $t->latestMessage?->created_at->toIso8601String(),
            'latest_message' => $t->latestMessage ? $this->message($t->latestMessage, $user) : null,
        ];
    }

    private function message(StaffMessage $m, User $user): array
    {
        return [
            'id' => $m->id, 'body' => $m->body, 'deleted' => $m->deleted_at !== null, 'mine' => $m->user_id === $user->id,
            'author' => $m->user?->name, 'created_at' => $m->created_at->toIso8601String(),
        ];
    }
}
