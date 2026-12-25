<?php

namespace App\Services;

use App\Http\Requests\Erp\DocumentRequest;
use App\Models\Expense;
use App\Models\Payment;
use App\Models\TeamMember;
use App\Models\User;
use App\Notifications\StaffNotification;
use Closure;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Symfony\Component\HttpFoundation\Response;

class ExpenseService
{
    public const RECEIPT = ['file', 'mimes:pdf,jpg,jpeg,png,webp', 'max:15360'];

    /** What the person who paid knows: they do not decide on VAT, the project or the status. */
    public static function rules(): array
    {
        return [
            'spent_on' => ['required', 'date_format:Y-m-d', 'before_or_equal:'.now(config('site.timezone'))->toDateString(), 'after:2000-01-01'],
            'category' => ['required', Rule::in(Expense::categories())],
            'label' => ['required', 'string', 'max:190'],
            'merchant' => ['nullable', 'string', 'max:190'],
            'currency' => ['sometimes', Rule::in(DocumentRequest::CURRENCIES)],
            'total' => ['required', 'numeric', 'gt:0', 'max:9999999999'],
            'method' => ['sometimes', Rule::in(Payment::METHODS)],
            'notes' => ['nullable', 'string', 'max:2000'],
        ];
    }

    public static function officeRules(): array
    {
        return self::rules() + [
            'tax_total' => ['nullable', 'numeric', 'min:0', 'lt:total'],
            'team_member_id' => ['nullable', 'integer', Rule::exists('team_members', 'id')->whereNull('deleted_at')],
            'client_project_id' => ['nullable', 'integer', Rule::exists('client_projects', 'id')->whereNull('deleted_at')],
        ];
    }

    public static function clean(array $data): array
    {
        foreach (['label' => 190, 'merchant' => 190, 'notes' => 2000] as $f => $max) {
            if (array_key_exists($f, $data)) {
                $data[$f] = Sanitizer::text($data[$f], $max, $f === 'notes');
            }
        }
        $data['label'] ??= '—';

        return $data;
    }

    /** Asked by someone from their own page: waits for an answer. */
    public function submit(TeamMember $member, array $data, UploadedFile $receipt, User $user): Expense
    {
        $expense = new Expense(self::clean($data) + ['team_member_id' => $member->id, 'status' => 'pending', 'created_by' => $user->id]);
        $this->store($expense, $receipt);
        $expense->save();
        $to = StaffDirectory::withAbility('expenses.manage')->reject(fn (User $u) => $u->id === $user->id);
        Notification::send($to, new StaffNotification('expense', 'expenses.submitted', ['name' => $member->full_name], $this->line($expense), '/admin/expenses?status=pending'));

        return $expense;
    }

    public function attach(Expense $expense, UploadedFile $file): Expense
    {
        $old = $expense->receipt_path;
        $this->store($expense, $file);
        $expense->save();
        if ($old) {
            Storage::disk('local')->delete($old);
        }

        return $expense;
    }

    /** Accept, refuse or pay back. Each step is allowed once, from the status it follows. */
    public function decide(Expense $expense, string $status, array $extra, User $user): Expense
    {
        $expense = $this->locked($expense, function (Expense $x) use ($status, $extra, $user) {
            $from = $status === 'reimbursed' ? 'approved' : 'pending';
            abort_unless($x->status === $from && $x->team_member_id !== null, 409, __('afd.expenses.already_answered', [], $user->locale ?: 'fr'));
            $x->fill($extra + ['status' => $status, 'decided_by' => $user->id])->save();
        });
        $person = $expense->member?->user;
        if ($person?->is_active && $person->id !== $user->id) {
            $person->notify(new StaffNotification('expense', 'expenses.'.$status, [], $this->line($expense), '/admin/my-space'));
        }

        return $expense;
    }

    /** @param Closure(Expense): void $change */
    public function locked(Expense $expense, Closure $change): Expense
    {
        return DB::transaction(function () use ($expense, $change) {
            $x = Expense::query()->lockForUpdate()->findOrFail($expense->id);
            $change($x);

            return $x;
        });
    }

    public static function receipt(Expense $x): Response
    {
        abort_unless($x->receipt_path && Storage::disk('local')->exists($x->receipt_path), 404);

        return Storage::disk('local')->download($x->receipt_path, $x->receipt_name, ['Cache-Control' => 'private, no-store', 'X-Content-Type-Options' => 'nosniff']);
    }

    public static function present(Expense $x): array
    {
        return [
            'id' => $x->id, 'reference' => $x->reference, 'spent_on' => $x->spent_on->toDateString(), 'category' => $x->category, 'label' => $x->label, 'merchant' => $x->merchant,
            'currency' => $x->currency ?? 'MAD', 'total' => $x->total, 'tax_total' => $x->tax_total ?? '0.00', 'method' => $x->method ?? 'card', 'status' => $x->status, 'decision_note' => $x->decision_note,
            'member' => $x->member ? ['id' => $x->member->id, 'full_name' => $x->member->full_name] : null,
            'client_project' => $x->clientProject ? ['id' => $x->clientProject->id, 'name' => $x->clientProject->name] : null,
            'reimbursed_on' => $x->reimbursed_on?->toDateString(), 'reimbursed_method' => $x->reimbursed_method, 'receipt_name' => $x->receipt_name, 'notes' => $x->notes,
            'created_at' => $x->created_at?->toIso8601String(),
        ];
    }

    private function store(Expense $expense, UploadedFile $file): void
    {
        $expense->receipt_path = (string) $file->store('expenses/'.now()->format('Y'), 'local');
        $expense->receipt_name = Sanitizer::text($file->getClientOriginalName(), 190) ?? 'document';
    }

    private function line(Expense $x): string
    {
        return $x->label.' · '.number_format((float) $x->total, 2, ',', ' ').' '.($x->currency ?? 'MAD');
    }
}
