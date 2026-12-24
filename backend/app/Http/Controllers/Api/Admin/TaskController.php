<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Planning\TaskRequest;
use App\Http\Resources\Planning\CrmLinks;
use App\Http\Resources\Planning\TaskResource;
use App\Models\Task;
use App\Models\User;
use App\Services\PlanningNotifier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpFoundation\Response;

class TaskController extends Controller
{
    private const WITH = ['assignee', 'creator', ...CrmLinks::RELATIONS];

    public function __construct(private PlanningNotifier $notifier) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $user = $request->user();
        $q = Task::query()->visibleTo($user)->with(self::WITH);
        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
            $q->where(fn ($w) => $w->where('title', 'like', $like)->orWhere('description', 'like', $like));
        }
        if ($status = $request->query('status')) {
            $status === 'open' ? $q->whereIn('status', Task::OPEN_STATUSES) : $q->where('status', $status);
        }
        if ($priority = $request->query('priority')) {
            $q->where('priority', $priority);
        }
        if ($assignee = $request->query('assigned_to')) {
            match ($assignee) {
                'me' => $q->where('assigned_to', $user->id),
                'none' => $q->whereNull('assigned_to'),
                default => $q->where('assigned_to', (int) $assignee),
            };
        }
        if ($request->boolean('overdue')) {
            $q->whereIn('status', Task::OPEN_STATUSES)->where('due_date', '<', Task::today());
        }
        if ($user->hasAbility('crm.view')) {
            foreach (['client_id', 'lead_id', 'client_project_id'] as $f) {
                if ($v = $request->query($f)) {
                    $q->where($f, $v);
                }
            }
        }
        if ($status === 'done') {
            $q->orderByDesc('completed_at');
        } else {
            $q->orderByRaw('due_date IS NULL')->orderBy('due_date')->orderByRaw("FIELD(priority, 'urgent', 'high', 'normal', 'low')");
        }

        return TaskResource::collection($q->orderByDesc('id')->paginate(min(100, max(5, (int) $request->query('per_page', 50))))->withQueryString());
    }

    public function show(Request $request, Task $task): TaskResource
    {
        $this->visible($request->user(), $task);

        return new TaskResource($task->load(self::WITH));
    }

    public function store(TaskRequest $request): JsonResponse
    {
        $task = Task::create($request->attributesToSave() + ['created_by' => $request->user()->id]);
        $this->notifier->task($task, 'task_assigned', $task->assignee, $request->user());

        return (new TaskResource($task->load(self::WITH)))->response()->setStatusCode(201);
    }

    public function update(TaskRequest $request, Task $task): TaskResource
    {
        $user = $request->user();
        $this->visible($user, $task);
        $data = $request->attributesToSave();
        // The person who received the task moves it forward; the rest belongs to its author.
        abort_if(! $task->canBeEditedBy($user) && array_diff(array_keys($data), ['status']) !== [], 403);

        $task->fill($data)->save();
        $reassigned = $task->wasChanged('assigned_to');
        $finished = $task->wasChanged('status') && $task->status === 'done';
        $task = $task->fresh(self::WITH);
        if ($reassigned) {
            $this->notifier->task($task, 'task_assigned', $task->assignee, $user);
        }
        if ($finished) {
            $this->notifier->task($task, 'task_done', $task->creator, $user);
        }

        return new TaskResource($task);
    }

    public function destroy(Request $request, Task $task): Response
    {
        $this->visible($request->user(), $task);
        abort_unless($task->canBeEditedBy($request->user()), 403);
        $task->delete();

        return response()->noContent();
    }

    /** Tasks of other people look as if they did not exist. */
    private function visible(User $user, Task $task): void
    {
        abort_unless($task->assigned_to === $user->id || $task->canBeEditedBy($user), 404);
    }
}
