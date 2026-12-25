<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\Expense;
use App\Models\Payment;
use App\Services\ExpenseService;
use App\Services\Sanitizer;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

class ExpenseController extends Controller
{
    private const WITH = ['member', 'clientProject'];

    public function __construct(private ExpenseService $expenses) {}

    public function index(Request $request): JsonResponse
    {
        $f = $request->validate([
            'search' => ['nullable', 'string', 'max:100'], 'status' => ['nullable', Rule::in([...Expense::STATUSES, 'to_reimburse'])], 'category' => ['nullable', Rule::in(Expense::categories())],
            'team_member_id' => ['nullable', 'integer'], 'client_project_id' => ['nullable', 'integer'],
            'date_from' => ['nullable', 'date_format:Y-m-d'], 'date_to' => ['nullable', 'date_format:Y-m-d'], 'per_page' => ['nullable', 'integer'],
        ]);
        $q = Expense::query()->with(self::WITH);
        if ($search = trim((string) ($f['search'] ?? ''))) {
            $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
            $q->where(fn ($w) => $w->where('reference', 'like', $like)->orWhere('label', 'like', $like)->orWhere('merchant', 'like', $like)
                ->orWhereHas('member', fn ($m) => $m->where('full_name', 'like', $like)));
        }
        if ($status = $f['status'] ?? null) {
            $status === 'to_reimburse' ? $q->toReimburse() : $q->where('status', $status);
        }
        foreach (['category', 'team_member_id', 'client_project_id'] as $k) {
            if (! empty($f[$k])) {
                $q->where($k, $f[$k]);
            }
        }
        if (! empty($f['date_from'])) {
            $q->where('spent_on', '>=', $f['date_from']);
        }
        if (! empty($f['date_to'])) {
            $q->where('spent_on', '<=', $f['date_to']);
        }
        // Amounts in different currencies are never added together.
        $totals = $q->clone()->withOnly([])->where('status', '!=', 'refused')->groupBy('currency')
            ->selectRaw("currency, SUM(CASE WHEN status IN ('approved','reimbursed') THEN total ELSE 0 END) AS spent, SUM(CASE WHEN status = 'pending' THEN total ELSE 0 END) AS pending, "
                ."SUM(CASE WHEN status = 'approved' AND team_member_id IS NOT NULL THEN total ELSE 0 END) AS to_reimburse")
            ->orderBy('currency')->toBase()->get()
            ->map(fn ($r) => ['currency' => $r->currency] + array_map(fn ($v) => number_format((float) $v, 2, '.', ''), ['spent' => $r->spent, 'pending' => $r->pending, 'to_reimburse' => $r->to_reimburse]))->all();
        $page = $q->orderByRaw("status = 'pending' DESC")->orderByDesc('spent_on')->orderByDesc('id')->paginate(min(100, max(5, (int) ($f['per_page'] ?? 25))));

        return response()->json([
            'data' => $page->getCollection()->map(fn ($x) => ExpenseService::present($x))->all(),
            'meta' => ['current_page' => $page->currentPage(), 'last_page' => $page->lastPage(), 'per_page' => $page->perPage(), 'total' => $page->total(), 'from' => $page->firstItem(), 'to' => $page->lastItem()],
            'totals' => $totals,
        ]);
    }

    public function show(Expense $expense): JsonResponse
    {
        return $this->one($expense);
    }

    public function store(Request $request): JsonResponse
    {
        $data = ExpenseService::clean($request->validate(ExpenseService::officeRules()));
        $data['tax_total'] ??= 0;

        return $this->one(Expense::create($data + ['status' => 'approved', 'created_by' => $request->user()->id]))->setStatusCode(201);
    }

    /** Once paid back, an expense no longer changes. */
    public function update(Request $request, Expense $expense): JsonResponse
    {
        $data = ExpenseService::clean($request->validate(ExpenseService::officeRules()));
        $data['tax_total'] ??= 0;

        return $this->one($this->expenses->locked($expense, function (Expense $x) use ($data, $request) {
            $this->open($x, $request);
            // A request waits for an answer because someone advanced the money: that person cannot be taken off it.
            if ($x->status === 'pending') {
                $data['team_member_id'] = $x->team_member_id;
            }
            $x->update($data);
        }));
    }

    public function destroy(Request $request, Expense $expense): Response
    {
        $this->expenses->locked($expense, function (Expense $x) use ($request) {
            $this->open($x, $request);
            $x->delete();
        });

        return response()->noContent();
    }

    public function decide(Request $request, Expense $expense): JsonResponse
    {
        $data = $request->validate(['status' => ['required', Rule::in(['approved', 'refused'])], 'note' => ['nullable', 'string', 'max:2000'], 'tax_total' => ['nullable', 'numeric', 'min:0', 'lt:'.$expense->total]]);

        return $this->one($this->expenses->decide($expense, $data['status'], array_filter([
            'decision_note' => Sanitizer::text($data['note'] ?? null, 2000, true), 'tax_total' => $data['tax_total'] ?? null,
        ], fn ($v) => $v !== null), $request->user()));
    }

    public function reimburse(Request $request, Expense $expense): JsonResponse
    {
        $data = $request->validate([
            'paid_at' => ['required', 'date_format:Y-m-d', 'before_or_equal:'.now(config('site.timezone'))->toDateString(), 'after_or_equal:'.$expense->spent_on->toDateString()],
            'method' => ['required', Rule::in(Payment::METHODS)],
        ]);

        return $this->one($this->expenses->decide($expense, 'reimbursed', ['reimbursed_on' => $data['paid_at'], 'reimbursed_method' => $data['method']], $request->user()));
    }

    public function attach(Request $request, Expense $expense): JsonResponse
    {
        $request->validate(['file' => ['required', ...ExpenseService::RECEIPT]]);

        return $this->one($this->expenses->attach($expense, $request->file('file')));
    }

    public function receipt(Expense $expense): Response
    {
        return ExpenseService::receipt($expense);
    }

    private function open(Expense $x, Request $request): void
    {
        abort_if(in_array($x->status, ['reimbursed', 'refused'], true), 409, __('afd.expenses.closed', [], $request->user()->locale ?: 'fr'));
    }

    private function one(Expense $expense): JsonResponse
    {
        return response()->json(['data' => ExpenseService::present($expense->refresh()->load(self::WITH))]);
    }
}
