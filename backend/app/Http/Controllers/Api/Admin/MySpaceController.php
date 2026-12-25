<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use App\Models\LeaveRequest;
use App\Models\TeamDocument;
use App\Models\TeamMember;
use App\Services\ExpenseService;
use App\Services\LeaveService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Arr;
use Symfony\Component\HttpFoundation\Response;

/** What a person sees of their own staff record. It needs the login account to be linked to that record. */
class MySpaceController extends Controller
{
    public function __construct(private LeaveService $leaves, private ExpenseService $expenses) {}

    public function show(Request $request): JsonResponse
    {
        $m = TeamMember::query()->where('user_id', $request->user()->id)->first();
        if (! $m) {
            return response()->json(['data' => null]);
        }

        return response()->json(['data' => [
            'member' => ['full_name' => $m->full_name, 'job_title' => $m->job_title, 'reference' => $m->reference, 'hire_date' => $m->hire_date?->toDateString(),
                'card_path' => $m->card_token ? '/fr/card/'.$m->card_token : null],
            'balance' => LeaveService::balance($m, $request->integer('year') ?: null),
            'leaves' => $m->leaves()->with('decider')->orderByDesc('starts_on')->limit(100)->get()->map(fn ($x) => LeaveService::present($x))->all(),
            'expenses' => Expense::query()->where('team_member_id', $m->id)->with(['member', 'clientProject'])->latest('spent_on')->latest('id')->limit(100)->get()
                ->map(fn ($x) => Arr::except(ExpenseService::present($x), ['tax_total', 'client_project']))->all(),
            'documents' => $m->documents()->where('is_shared', true)->latest('id')->get()->map(fn ($d) => TeamFileController::presentDocument($d))->all(),
        ]]);
    }

    public function requestLeave(Request $request): JsonResponse
    {
        $leave = $this->leaves->request($this->member($request), $request->validate(LeaveService::rules()), $request->user());

        return response()->json(['data' => LeaveService::present($leave->fresh('decider'))], 201);
    }

    public function cancelLeave(Request $request, LeaveRequest $leaveRequest): JsonResponse
    {
        abort_unless($leaveRequest->team_member_id === $this->member($request)->id, 404);
        abort_unless($leaveRequest->status === 'pending', 409, __('afd.hr.leave_decided', [], $request->user()->locale ?: 'fr'));
        $leaveRequest->update(['status' => 'cancelled']);

        return response()->json(['data' => LeaveService::present($leaveRequest)]);
    }

    public function document(Request $request, TeamDocument $teamDocument): Response
    {
        abort_unless($teamDocument->is_shared && $teamDocument->team_member_id === $this->member($request)->id, 404);

        return TeamFileController::download($teamDocument);
    }

    public function submitExpense(Request $request): JsonResponse
    {
        $data = $request->validate(ExpenseService::rules() + ['file' => ['required', ...ExpenseService::RECEIPT]]);
        $expense = $this->expenses->submit($this->member($request), Arr::except($data, 'file'), $request->file('file'), $request->user());

        return response()->json(['data' => ExpenseService::present($expense->refresh())], 201);
    }

    public function cancelExpense(Request $request, Expense $expense): Response
    {
        abort_unless($expense->team_member_id === $this->member($request)->id, 404);
        $this->expenses->locked($expense, function (Expense $x) use ($request) {
            abort_unless($x->status === 'pending', 409, __('afd.expenses.already_answered', [], $request->user()->locale ?: 'fr'));
            $x->delete();
        });

        return response()->noContent();
    }

    public function expenseReceipt(Request $request, Expense $expense): Response
    {
        abort_unless($expense->team_member_id === $this->member($request)->id, 404);

        return ExpenseService::receipt($expense);
    }

    private function member(Request $request): TeamMember
    {
        return TeamMember::query()->where('user_id', $request->user()->id)->firstOrFail();
    }
}
