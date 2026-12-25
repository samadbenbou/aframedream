<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\LeaveRequest;
use App\Models\TeamMember;
use App\Services\LeaveService;
use App\Services\Sanitizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/** Leave of the whole team. */
class LeaveController extends Controller
{
    public function __construct(private LeaveService $leaves) {}

    public function index(Request $request): JsonResponse
    {
        $q = LeaveRequest::query()->with(['member', 'decider']);
        if ($status = $request->query('status')) {
            $q->where('status', $status);
        }
        if ($member = $request->query('team_member_id')) {
            $q->where('team_member_id', $member);
        }
        $page = $q->orderByRaw("FIELD(status, 'pending') DESC")->orderByDesc('starts_on')->orderByDesc('id')->paginate(min(100, max(5, (int) $request->query('per_page', 25))));
        $year = (int) $request->query('year', now(config('site.timezone'))->format('Y'));

        return response()->json([
            'data' => $page->getCollection()->map(fn ($x) => $this->present($x))->all(),
            'meta' => ['current_page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'per_page' => $page->perPage(), 'total' => $page->total(), 'from' => $page->firstItem(), 'to' => $page->lastItem()],
            'balances' => LeaveService::balances(TeamMember::query()->where('status', '!=', 'left')->orderBy('full_name')->limit(300)->get(), $year),
        ]);
    }

    /** Recorded by whoever manages the team, for someone without a dashboard account. */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(LeaveService::rules() + [
            'team_member_id' => ['required', 'integer', Rule::exists('team_members', 'id')->whereNull('deleted_at')],
            'days' => ['nullable', 'numeric', 'min:0', 'max:400'],
            'approved' => ['sometimes', 'boolean'],
        ]);
        $leave = $this->leaves->request(TeamMember::findOrFail($data['team_member_id']), $data, $request->user());
        if ($data['approved'] ?? false) {
            $this->leaves->decide($leave, $request->user(), 'approved', null, null);
        }

        return response()->json(['data' => $this->present($leave->fresh(['member', 'decider']))], 201);
    }

    public function decide(Request $request, LeaveRequest $leaveRequest): JsonResponse
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['approved', 'refused', 'cancelled'])],
            'note' => ['nullable', 'string', 'max:2000'],
            'days' => ['nullable', 'numeric', 'min:0', 'max:400'],
        ]);
        // A pending request can be decided; an approved one can only be cancelled.
        abort_unless($leaveRequest->status === 'pending' || ($leaveRequest->status === 'approved' && $data['status'] === 'cancelled'), 409, __('afd.hr.leave_decided', [], $request->user()->locale ?: 'fr'));
        $this->leaves->decide($leaveRequest, $request->user(), $data['status'], Sanitizer::text($data['note'] ?? null, 2000, true), isset($data['days']) ? (float) $data['days'] : null);

        return response()->json(['data' => $this->present($leaveRequest->fresh(['member', 'decider']))]);
    }

    private function present(LeaveRequest $x): array
    {
        return LeaveService::present($x) + ['member' => $x->member ? ['id' => $x->member->id, 'full_name' => $x->member->full_name] : null];
    }
}
