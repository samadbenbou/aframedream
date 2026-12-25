<?php

namespace App\Services\Assistant;

use App\Models\CalendarEvent;
use App\Models\Invoice;
use App\Models\Lead;
use App\Models\Quotation;
use App\Models\Setting;
use App\Models\Task;
use App\Models\User;
use App\Services\DashboardService;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

/** What the assistant may know when it answers someone: never more than that person can open. No phone numbers or e-mail addresses. */
class AssistantContext
{
    /** Screens it may send people to, with the ability each one needs. */
    private const PAGES = [
        '/admin/calendar' => ['calendar', 'planning.use'], '/admin/tasks' => ['tasks', 'planning.use'], '/admin/appointments' => ['meetings booked on the website', 'crm.view'],
        '/admin/my-space' => ['own leave requests, documents and expense refunds', null],
        '/admin/leads' => ['leads (requests from the website)', 'crm.view'], '/admin/clients' => ['clients', 'crm.view'], '/admin/client-projects' => ['client projects', 'crm.view'],
        '/admin/quotations' => ['quotations', 'quotes.view'], '/admin/quotations/new' => ['new quotation', 'quotes.manage'],
        '/admin/invoices' => ['client invoices and payments', 'invoices.view'], '/admin/invoices/new' => ['new invoice', 'invoices.manage'],
        '/admin/coupons' => ['promo codes', 'quotes.view'], '/admin/contracts' => ['contracts and signatures', 'contracts.view'],
        '/admin/suppliers' => ['suppliers', 'purchases.view'], '/admin/supplier-invoices' => ['supplier invoices', 'purchases.view'],
        '/admin/expenses' => ['expenses', 'expenses.view'], '/admin/accounting' => ['accounting', 'accounting.view'],
        '/admin/team' => ['staff records', 'team.view'], '/admin/leave' => ['leave', 'team.view'],
        '/admin/content/pages' => ['website pages', 'cms.manage'], '/admin/content/blog' => ['blog articles', 'cms.manage'], '/admin/content/media' => ['photos', 'cms.manage'],
        '/admin/messages' => ['messages between colleagues', 'messages.use'], '/admin/tickets' => ['support tickets', 'tickets.manage'], '/admin/chat' => ['live chat with visitors', 'chat.use'],
        '/admin/settings' => ['company settings', 'settings.manage'], '/admin/users' => ['accounts and roles', 'users.manage'], '/admin/profile' => ['own profile, password, notifications', null],
    ];

    /** @return array<string, string> address => what it is for */
    public function pages(User $user): array
    {
        return array_map(fn ($p) => $p[0], array_filter(self::PAGES, fn ($p) => $p[1] === null || $user->hasAbility($p[1])));
    }

    public function facts(User $user): array
    {
        $zone = config('site.timezone');
        $today = Task::today();
        $facts = [];
        if ($user->hasAbility('planning.use')) {
            $facts['my_events_next_7_days'] = CalendarEvent::query()->concerning($user)->where('ends_at', '>=', now())->where('starts_at', '<', now()->addDays(7))
                ->orderBy('starts_at')->limit(20)->get()
                ->map(fn ($e) => array_filter(['title' => $e->title, 'start' => CarbonImmutable::parse($e->starts_at)->setTimezone($zone)->format($e->all_day ? 'D Y-m-d' : 'D Y-m-d H:i'), 'place' => $e->location]))->all();
            $facts['my_open_tasks'] = Task::query()->where('assigned_to', $user->id)->whereIn('status', Task::OPEN_STATUSES)
                ->orderByRaw('due_date IS NULL')->orderBy('due_date')->limit(20)->get()
                ->map(fn ($t) => array_filter(['title' => $t->title, 'due' => $t->due_date?->toDateString(), 'late' => $t->isOverdue(), 'priority' => $t->priority]))->all();
        }
        if ($user->hasAbility('crm.view')) {
            $facts['leads'] = [
                'not_yet_contacted' => Lead::where('status', 'new')->count(), 'received_last_7_days' => Lead::where('created_at', '>=', now()->subDays(7))->count(),
                'latest' => Lead::query()->latest()->limit(5)->get()->map(fn ($l) => ['name' => $l->full_name, 'type' => $l->type, 'status' => $l->status, 'on' => $l->created_at->toDateString()])->all(),
            ];
        }
        if ($user->hasAbility('quotes.view')) {
            $facts['quotations_waiting_for_an_answer'] = [
                'count' => Quotation::where('status', 'sent')->count(),
                'latest' => Quotation::query()->with('client')->where('status', 'sent')->latest('issue_date')->limit(8)->get()
                    ->map(fn ($q) => ['number' => $q->number, 'client' => $q->client?->display_name, 'total' => "$q->total $q->currency", 'valid_until' => $q->valid_until?->toDateString()])->all(),
            ];
        }
        if ($user->hasAbility('invoices.view')) {
            $open = fn () => Invoice::query()->whereIn('status', DashboardService::OPEN_INVOICE);
            $facts['unpaid_invoices'] = [
                'count' => $open()->count(), 'late_count' => $open()->where('due_date', '<', $today)->count(),
                'left_to_pay' => $open()->groupBy('currency')->select('currency', DB::raw('SUM(total - amount_paid) as due'))->pluck('due', 'currency')->all(),
                'oldest' => $open()->with('client')->orderBy('due_date')->limit(8)->get()
                    ->map(fn ($i) => ['number' => $i->number, 'client' => $i->client?->display_name, 'left_to_pay' => number_format($i->total - $i->amount_paid, 2, '.', '')." $i->currency", 'due' => $i->due_date?->toDateString()])->all(),
            ];
        }

        return $facts;
    }

    public function currency(): string
    {
        return (string) Setting::get('documents.currency', 'MAD');
    }
}
