<?php

namespace App\Services;

use App\Models\ClientProject;
use App\Models\Expense;
use App\Models\Invoice;
use App\Models\Payment;
use App\Models\Setting;
use App\Models\SupplierInvoice;
use App\Models\SupplierPayment;
use Carbon\CarbonImmutable;
use Generator;
use Illuminate\Database\Eloquent\Builder;

/**
 * Figures and journal of a period, computed from invoices, payments and expenses: nothing is stored twice.
 * Only the company's currency is counted; documents in another currency are listed apart, never converted.
 */
class AccountingService
{
    private string $currency;

    public function __construct(private string $from, private string $to)
    {
        $this->currency = (string) Setting::get('documents.currency', 'MAD') ?: 'MAD';
    }

    public function summary(): array
    {
        $months = [];
        for ($m = CarbonImmutable::parse($this->from)->startOfMonth(); $m->toDateString() <= $this->to; $m = $m->addMonth()) {
            $months[$m->format('Y-m')] = ['month' => $m->format('Y-m'), 'income' => 0.0, 'costs' => 0.0, 'cash_in' => 0.0, 'cash_out' => 0.0];
        }
        $sum = array_fill_keys(['sales', 'sales_vat', 'purchases', 'purchases_vat', 'expenses', 'expenses_vat', 'collected', 'collected_vat', 'paid', 'paid_vat', 'expenses_paid', 'reimbursed'], 0.0);
        $add = function (string $key, float $amount, string $date, ?string $column) use (&$sum, &$months) {
            $sum[$key] += $amount;
            if ($column && isset($months[$m = substr($date, 0, 7)])) {
                $months[$m][$column] += $amount;
            }
        };
        $day = fn ($v) => substr((string) $v, 0, 10);
        $projects = [];
        $project = function (?int $id, string $column, float $amount) use (&$projects) {
            if ($id) {
                $projects[$id] ??= ['income' => 0.0, 'costs' => 0.0];
                $projects[$id][$column] += $amount;
            }
        };

        foreach ($this->invoices()->toBase()->get(['issue_date', 'total', 'tax_total', 'client_project_id']) as $x) {
            $add('sales', $x->total - $x->tax_total, $day($x->issue_date), 'income');
            $sum['sales_vat'] += (float) $x->tax_total;
            $project($x->client_project_id, 'income', $x->total - $x->tax_total);
        }
        foreach ($this->supplierInvoices()->toBase()->get(['issue_date', 'total', 'tax_total', 'client_project_id']) as $x) {
            $add('purchases', $x->total - $x->tax_total, $day($x->issue_date), 'costs');
            $sum['purchases_vat'] += (float) $x->tax_total;
            $project($x->client_project_id, 'costs', $x->total - $x->tax_total);
        }
        $categories = [];
        foreach ($this->expenses()->toBase()->get(['spent_on', 'total', 'tax_total', 'client_project_id', 'category', 'team_member_id']) as $x) {
            $net = $x->total - $x->tax_total;
            $add('expenses', $net, $day($x->spent_on), 'costs');
            $sum['expenses_vat'] += (float) $x->tax_total;
            $categories[$x->category] = ($categories[$x->category] ?? 0) + $net;
            $project($x->client_project_id, 'costs', $net);
            if ($x->team_member_id === null) {
                $add('expenses_paid', (float) $x->total, $day($x->spent_on), 'cash_out');
            }
        }
        foreach ($this->payments()->with('invoice')->get() as $p) {
            $add('collected', (float) $p->amount, $p->paid_at->toDateString(), 'cash_in');
            $sum['collected_vat'] += self::share($p->amount, $p->invoice);
        }
        foreach ($this->supplierPayments()->with('invoice')->get() as $p) {
            $add('paid', (float) $p->amount, $p->paid_at->toDateString(), 'cash_out');
            $sum['paid_vat'] += self::share($p->amount, $p->invoice);
        }
        foreach ($this->reimbursements()->toBase()->get(['total', 'reimbursed_on']) as $x) {
            $add('reimbursed', (float) $x->total, $day($x->reimbursed_on), 'cash_out');
        }

        arsort($categories);
        $f = fn (float $v) => number_format(round($v, 2) + 0.0, 2, '.', '');
        $names = ClientProject::withTrashed()->whereIn('id', array_keys($projects))->pluck('name', 'id');
        uasort($projects, fn ($a, $b) => $b['income'] + $b['costs'] <=> $a['income'] + $a['costs']);

        return [
            'from' => $this->from, 'to' => $this->to, 'currency' => $this->currency,
            'income' => $f($sum['sales']), 'purchases' => $f($sum['purchases']), 'expenses' => $f($sum['expenses']), 'result' => $f($sum['sales'] - $sum['purchases'] - $sum['expenses']),
            'cash_in' => $f($sum['collected']), 'cash_out' => $f($sum['paid'] + $sum['expenses_paid'] + $sum['reimbursed']),
            'vat' => [
                'on_payments' => $this->vat($f, $sum['collected_vat'], $sum['paid_vat'] + $sum['expenses_vat']),
                'on_invoices' => $this->vat($f, $sum['sales_vat'], $sum['purchases_vat'] + $sum['expenses_vat']),
            ],
            // What is owed today, whatever the period.
            'receivable' => $f((float) Invoice::query()->whereIn('status', DashboardService::OPEN_INVOICE)->where('currency', $this->currency)->selectRaw('SUM(total - amount_paid) AS v')->value('v')),
            'payable' => $f((float) SupplierInvoice::query()->open()->where('currency', $this->currency)->selectRaw('SUM(total - amount_paid) AS v')->value('v')),
            'to_reimburse' => $f((float) Expense::query()->toReimburse()->where('currency', $this->currency)->sum('total')),
            'months' => array_map(fn ($m) => ['month' => $m['month'], 'income' => $f($m['income']), 'costs' => $f($m['costs']), 'cash_in' => $f($m['cash_in']), 'cash_out' => $f($m['cash_out'])], array_values($months)),
            'categories' => array_map(fn ($k, $v) => ['category' => $k, 'amount' => $f($v)], array_keys($categories), $categories),
            'projects' => array_map(fn ($id, $p) => ['id' => $id, 'name' => $names[$id] ?? '#'.$id, 'income' => $f($p['income']), 'costs' => $f($p['costs']), 'margin' => $f($p['income'] - $p['costs'])], array_keys(array_slice($projects, 0, 20, true)), array_slice($projects, 0, 20)),
            'other_currencies' => $this->invoices(false)->count() + $this->supplierInvoices(false)->count() + $this->expenses(false)->count(),
        ];
    }

    /**
     * Journal lines [date, journal, document, account, label, debit, credit]. Each document balances: its debits equal its credits.
     *
     * @return Generator<array{0: string, 1: string, 2: string, 3: string, 4: string, 5: float, 6: float}>
     */
    public function entries(): Generator
    {
        $a = config('accounting.accounts');
        foreach ($this->invoices()->with('client')->orderBy('issue_date')->orderBy('id')->lazy() as $x) {
            $label = trim($x->client?->display_name.' '.$x->subject);
            yield from $this->balanced($x->issue_date->toDateString(), 'VTE', (string) $x->number, $label, [
                [$a['clients'], (float) $x->total], [$a['sales'], -((float) $x->total - (float) $x->tax_total)], [$a['vat_collected'], -(float) $x->tax_total],
            ]);
        }
        foreach ($this->supplierInvoices()->with('supplier')->orderBy('issue_date')->orderBy('id')->lazy() as $x) {
            $account = config('accounting.supplier_categories')[$x->supplier?->category] ?? '3497';
            yield from $this->balanced($x->issue_date->toDateString(), 'ACH', $x->reference, trim($x->supplier?->name.' '.$x->supplier_number), [
                [$account, (float) $x->total - (float) $x->tax_total], [$a['vat_recoverable'], (float) $x->tax_total], [$a['suppliers'], -(float) $x->total],
            ]);
        }
        foreach ($this->expenses()->with('member')->orderBy('spent_on')->orderBy('id')->lazy() as $x) {
            $account = config('accounting.expense_categories')[$x->category] ?? '3497';
            // Advanced by someone of the team: owed to them until they are paid back.
            [$journal, $credit] = $x->team_member_id ? ['OD', $a['staff']] : $this->treasury($x->method);
            yield from $this->balanced($x->spent_on->toDateString(), $journal, $x->reference, implode(' ', array_filter([$x->label, $x->merchant, $x->member?->full_name])), [
                [$account, (float) $x->total - (float) $x->tax_total], [$a['vat_recoverable'], (float) $x->tax_total], [$credit, -(float) $x->total],
            ]);
        }
        foreach ($this->payments()->with('invoice.client')->orderBy('paid_at')->orderBy('id')->lazy() as $x) {
            [$journal, $account] = $this->treasury($x->method);
            yield from $this->balanced($x->paid_at->toDateString(), $journal, (string) $x->invoice->number, trim($x->invoice->client?->display_name.' '.$x->reference), [[$account, (float) $x->amount], [$a['clients'], -(float) $x->amount]]);
        }
        foreach ($this->supplierPayments()->with('invoice.supplier')->orderBy('paid_at')->orderBy('id')->lazy() as $x) {
            [$journal, $account] = $this->treasury($x->method);
            yield from $this->balanced($x->paid_at->toDateString(), $journal, $x->invoice->reference, trim($x->invoice->supplier?->name.' '.$x->reference), [[$a['suppliers'], (float) $x->amount], [$account, -(float) $x->amount]]);
        }
        foreach ($this->reimbursements()->with('member')->orderBy('reimbursed_on')->orderBy('id')->lazy() as $x) {
            [$journal, $account] = $this->treasury($x->reimbursed_method);
            yield from $this->balanced($x->reimbursed_on->toDateString(), $journal, $x->reference, (string) $x->member?->full_name, [[$a['staff'], (float) $x->total], [$account, -(float) $x->total]]);
        }
    }

    /** @param list<array{0: string, 1: float}> $lines account and amount, positive for a debit */
    private function balanced(string $date, string $journal, string $document, string $label, array $lines): Generator
    {
        foreach ($lines as [$account, $amount]) {
            if (abs($amount) >= 0.005) {
                yield [$date, $journal, $document, $account, $label, $amount > 0 ? round($amount, 2) : 0.0, $amount < 0 ? round(-$amount, 2) : 0.0];
            }
        }
    }

    /** @return array{0: string, 1: string} journal and account of the money */
    private function treasury(?string $method): array
    {
        return $method === 'cash' ? ['CAI', config('accounting.accounts.cash')] : ['BQ', config('accounting.accounts.bank')];
    }

    /** Part of a payment that is VAT, in proportion to the invoice. */
    private static function share(mixed $amount, Invoice|SupplierInvoice|null $invoice): float
    {
        return $invoice && (float) $invoice->total > 0 ? (float) $amount * (float) $invoice->tax_total / (float) $invoice->total : 0.0;
    }

    private function vat(callable $f, float $collected, float $deductible): array
    {
        return ['collected' => $f($collected), 'deductible' => $f($deductible), 'balance' => $f($collected - $deductible)];
    }

    private function period(Builder $q, string $column, bool $own = true): Builder
    {
        return $q->whereBetween($column, [$this->from, $this->to])->where('currency', $own ? '=' : '!=', $this->currency);
    }

    private function invoices(bool $own = true): Builder
    {
        return $this->period(Invoice::query()->whereNotIn('status', ['draft', 'cancelled']), 'issue_date', $own);
    }

    private function supplierInvoices(bool $own = true): Builder
    {
        return $this->period(SupplierInvoice::query()->where('status', '!=', 'cancelled'), 'issue_date', $own);
    }

    private function expenses(bool $own = true): Builder
    {
        return $this->period(Expense::query()->counted(), 'spent_on', $own);
    }

    private function reimbursements(): Builder
    {
        return $this->period(Expense::query()->where('status', 'reimbursed'), 'reimbursed_on');
    }

    private function payments(): Builder
    {
        return Payment::query()->whereBetween('paid_at', [$this->from, $this->to])->whereHas('invoice', fn ($q) => $q->whereNotIn('status', ['draft', 'cancelled'])->where('currency', $this->currency));
    }

    private function supplierPayments(): Builder
    {
        return SupplierPayment::query()->whereBetween('paid_at', [$this->from, $this->to])->whereHas('invoice', fn ($q) => $q->where('status', '!=', 'cancelled')->where('currency', $this->currency));
    }
}
