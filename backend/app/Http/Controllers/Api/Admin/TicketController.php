<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Support\TicketResource;
use App\Models\Task;
use App\Models\Ticket;
use App\Services\Sanitizer;
use App\Services\TicketService;
use App\Support\Locales;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

class TicketController extends Controller
{
    private const WITH = ['client', 'clientProject', 'assignee', 'messages.user'];

    public function __construct(private TicketService $tickets) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $q = Ticket::query()->with(['client', 'assignee']);
        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
            $q->where(fn ($w) => $w->where('subject', 'like', $like)->orWhere('reference', 'like', $like)->orWhere('name', 'like', $like)
                ->orWhere('email', 'like', $like)->orWhere('phone', 'like', $like));
        }
        if ($status = $request->query('status')) {
            $status === 'active' ? $q->whereIn('status', Ticket::ACTIVE_STATUSES) : $q->where('status', $status);
        }
        foreach (['category', 'priority', 'client_id'] as $f) {
            if ($v = $request->query($f)) {
                $q->where($f, $v);
            }
        }
        if ($assignee = $request->query('assigned_to')) {
            match ($assignee) {
                'me' => $q->where('assigned_to', $request->user()->id),
                'none' => $q->whereNull('assigned_to'),
                default => $q->where('assigned_to', (int) $assignee),
            };
        }
        $q->orderByRaw("FIELD(status, 'open', 'in_progress', 'waiting', 'resolved')")
            ->orderByRaw("FIELD(priority, 'urgent', 'high', 'normal', 'low')")->orderByDesc('last_message_at');

        return TicketResource::collection($q->paginate(min(100, max(5, (int) $request->query('per_page', 25))))->withQueryString());
    }

    public function show(Ticket $ticket): TicketResource
    {
        return new TicketResource($ticket->load(self::WITH));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate($this->rules(true) + ['message' => ['required', 'string', 'max:5000']]);
        $user = $request->user();
        $ticket = DB::transaction(function () use ($data, $user) {
            $ticket = Ticket::create($this->clean($data) + ['created_by' => $user->id]);
            // What the client reported, written down by a member of staff: a note, so the client's page starts with an answer.
            $ticket->messages()->create(['user_id' => $user->id, 'is_internal' => true, 'body' => Sanitizer::text($data['message'], 5000, true) ?? '—']);

            return $ticket;
        });
        $this->tickets->assigned($ticket, $user);

        return (new TicketResource($ticket->load(self::WITH)))->response()->setStatusCode(201);
    }

    public function update(Request $request, Ticket $ticket): TicketResource
    {
        $ticket->fill($this->clean($request->validate($this->rules(false))))->save();
        if ($ticket->wasChanged('assigned_to')) {
            $this->tickets->assigned($ticket->load('assignee'), $request->user());
        }

        return new TicketResource($ticket->fresh(self::WITH));
    }

    public function reply(Request $request, Ticket $ticket): JsonResponse
    {
        $data = $request->validate(['body' => ['required', 'string', 'max:5000'], 'is_internal' => ['sometimes', 'boolean']]);
        $body = Sanitizer::text($data['body'], 5000, true);
        abort_if($body === null, 422);
        $this->tickets->staffReply($ticket, $request->user(), $body, (bool) ($data['is_internal'] ?? false));

        return (new TicketResource($ticket->fresh(self::WITH)))->response()->setStatusCode(201);
    }

    public function destroy(Ticket $ticket): Response
    {
        $ticket->delete();

        return response()->noContent();
    }

    private function rules(bool $create): array
    {
        $need = $create ? 'required' : 'sometimes';

        return [
            'subject' => [$need, 'string', 'max:190'],
            'name' => [$need, 'string', 'max:120'],
            'category' => ['sometimes', Rule::in(Ticket::CATEGORIES)],
            'priority' => ['sometimes', Rule::in(Task::PRIORITIES)],
            'status' => ['sometimes', Rule::in(Ticket::STATUSES)],
            'email' => ['sometimes', 'nullable', 'email', 'max:190'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:40'],
            'locale' => ['sometimes', Rule::in(Locales::ALL)],
            'assigned_to' => ['sometimes', 'nullable', 'integer', Rule::exists('users', 'id')],
            'client_id' => ['sometimes', 'nullable', 'integer', Rule::exists('clients', 'id')->whereNull('deleted_at')],
            'client_project_id' => ['sometimes', 'nullable', 'integer', Rule::exists('client_projects', 'id')->whereNull('deleted_at')],
        ];
    }

    private function clean(array $data): array
    {
        unset($data['message']);
        foreach (['subject' => 190, 'name' => 120] as $f => $max) {
            if (array_key_exists($f, $data)) {
                $data[$f] = Sanitizer::text($data[$f], $max) ?? '—';
            }
        }
        if (array_key_exists('email', $data)) {
            $data['email'] = Sanitizer::email($data['email']);
        }
        if (array_key_exists('phone', $data)) {
            $data['phone'] = Sanitizer::phone($data['phone']);
        }

        return $data;
    }
}
