<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Models\BlogPost;
use App\Models\CalendarEvent;
use App\Models\Client;
use App\Models\Contract;
use App\Models\Expense;
use App\Models\Invoice;
use App\Models\Lead;
use App\Models\Quotation;
use App\Models\Service;
use App\Models\Supplier;
use App\Models\SupplierInvoice;
use App\Models\Task;
use App\Models\TeamMember;
use App\Models\Ticket;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Global dashboard search; each group is only searched when the user holds the matching ability. */
class SearchController extends Controller
{
    public function search(Request $request): JsonResponse
    {
        $q = trim((string) $request->query('q', ''));
        $user = $request->user();
        $l = $user->locale ?: 'fr';
        $empty = ['leads' => [], 'clients' => [], 'quotations' => [], 'invoices' => [], 'suppliers' => [], 'supplier_invoices' => [], 'team' => [], 'tasks' => [], 'events' => [], 'tickets' => [], 'contracts' => [], 'expenses' => [], 'services' => [], 'posts' => []];
        if (mb_strlen($q) < 2) {
            return response()->json(['data' => $empty]);
        }
        $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $q).'%';
        $out = $empty;

        if ($user->hasAbility('crm.view')) {
            $out['leads'] = Lead::query()->where(fn ($w) => $w->where('full_name', 'like', $like)->orWhere('email', 'like', $like)
                ->orWhere('phone', 'like', $like)->orWhere('reference', 'like', $like))
                ->latest()->limit(5)->get()
                ->map(fn ($x) => ['id' => $x->id, 'type' => 'lead', 'title' => $x->full_name, 'subtitle' => $x->reference.' · '.$x->email, 'url' => '/admin/leads/'.$x->id])->all();
            $out['clients'] = Client::query()->where(fn ($w) => $w->where('name', 'like', $like)->orWhere('company_name', 'like', $like)
                ->orWhere('email', 'like', $like)->orWhere('reference', 'like', $like)->orWhere('phone', 'like', $like))
                ->latest()->limit(5)->get()
                ->map(fn ($x) => ['id' => $x->id, 'type' => 'client', 'title' => $x->display_name, 'subtitle' => $x->reference.($x->email ? ' · '.$x->email : ''), 'url' => '/admin/clients/'.$x->id])->all();
        }
        if ($user->hasAbility('quotes.view')) {
            $out['quotations'] = Quotation::query()->with('client')->where(fn ($w) => $w->where('number', 'like', $like)->orWhere('subject', 'like', $like)
                ->orWhereHas('client', fn ($c) => $c->where('name', 'like', $like)->orWhere('company_name', 'like', $like)))
                ->latest()->limit(5)->get()
                ->map(fn ($x) => ['id' => $x->id, 'type' => 'quotation', 'title' => $x->number, 'subtitle' => $x->client?->display_name.' · '.$x->total.' '.$x->currency, 'url' => '/admin/quotations/'.$x->id])->all();
        }
        if ($user->hasAbility('invoices.view')) {
            $out['invoices'] = Invoice::query()->with('client')->where(fn ($w) => $w->where('number', 'like', $like)->orWhere('subject', 'like', $like)
                ->orWhereHas('client', fn ($c) => $c->where('name', 'like', $like)->orWhere('company_name', 'like', $like)))
                ->latest()->limit(5)->get()
                ->map(fn ($x) => ['id' => $x->id, 'type' => 'invoice', 'title' => $x->number ?? ('#'.$x->id), 'subtitle' => $x->client?->display_name.' · '.$x->total.' '.$x->currency, 'url' => '/admin/invoices/'.$x->id])->all();
        }
        if ($user->hasAbility('purchases.view')) {
            $out['suppliers'] = Supplier::query()->where(fn ($w) => $w->where('name', 'like', $like)->orWhere('contact_name', 'like', $like)
                ->orWhere('email', 'like', $like)->orWhere('reference', 'like', $like)->orWhere('phone', 'like', $like))
                ->latest()->limit(5)->get()
                ->map(fn ($x) => ['id' => $x->id, 'type' => 'supplier', 'title' => $x->name, 'subtitle' => $x->reference.($x->city ? ' · '.$x->city : ''), 'url' => '/admin/suppliers/'.$x->id])->all();
            $out['supplier_invoices'] = SupplierInvoice::query()->with('supplier')->where(fn ($w) => $w->where('reference', 'like', $like)
                ->orWhere('supplier_number', 'like', $like)->orWhere('subject', 'like', $like))
                ->latest()->limit(5)->get()
                ->map(fn ($x) => ['id' => $x->id, 'type' => 'supplier_invoice', 'title' => $x->supplier_number, 'subtitle' => $x->supplier?->name.' · '.$x->total.' '.$x->currency, 'url' => '/admin/supplier-invoices?open='.$x->id])->all();
        }
        if ($user->hasAbility('team.view')) {
            $out['team'] = TeamMember::query()->where(fn ($w) => $w->where('full_name', 'like', $like)->orWhere('job_title', 'like', $like)
                ->orWhere('phone', 'like', $like)->orWhere('reference', 'like', $like))
                ->orderBy('full_name')->limit(5)->get()
                ->map(fn ($x) => ['id' => $x->id, 'type' => 'team_member', 'title' => $x->full_name, 'subtitle' => $x->reference.($x->job_title ? ' · '.$x->job_title : ''), 'url' => '/admin/team?search='.urlencode($x->reference)])->all();
        }
        if ($user->hasAbility('planning.use')) {
            $out['tasks'] = Task::query()->visibleTo($user)->where('title', 'like', $like)->latest()->limit(5)->get()
                ->map(fn ($x) => ['id' => $x->id, 'type' => 'task', 'title' => $x->title, 'subtitle' => $x->due_date?->toDateString(), 'url' => '/admin/tasks?open='.$x->id])->all();
            $out['events'] = CalendarEvent::query()->visibleTo($user)->where(fn ($w) => $w->where('title', 'like', $like)->orWhere('location', 'like', $like))
                ->orderByDesc('starts_at')->limit(5)->get()
                ->map(fn ($x) => ['id' => $x->id, 'type' => 'event', 'title' => $x->title, 'subtitle' => $x->starts_at->toDateString().($x->location ? ' · '.$x->location : ''), 'url' => '/admin/calendar?open='.$x->id])->all();
        }
        if (Contract::kindsFor($user)) {
            $out['contracts'] = Contract::query()->visibleTo($user)->where(fn ($w) => $w->where('reference', 'like', $like)->orWhere('title', 'like', $like)->orWhere('signer_name', 'like', $like))
                ->latest('id')->limit(5)->get()
                ->map(fn ($x) => ['id' => $x->id, 'type' => 'contract', 'title' => $x->title, 'subtitle' => $x->reference.' · '.$x->signer_name, 'url' => '/admin/contracts/'.$x->id])->all();
        }
        if ($user->hasAbility('expenses.view')) {
            $out['expenses'] = Expense::query()->where(fn ($w) => $w->where('reference', 'like', $like)->orWhere('label', 'like', $like)->orWhere('merchant', 'like', $like))
                ->latest('id')->limit(5)->get()
                ->map(fn ($x) => ['id' => $x->id, 'type' => 'expense', 'title' => $x->label, 'subtitle' => $x->reference.($x->merchant ? ' · '.$x->merchant : ''), 'url' => '/admin/expenses?open='.$x->id])->all();
        }
        if ($user->hasAbility('tickets.manage')) {
            $out['tickets'] = Ticket::query()->where(fn ($w) => $w->where('reference', 'like', $like)->orWhere('subject', 'like', $like)->orWhere('name', 'like', $like)->orWhere('email', 'like', $like))
                ->latest()->limit(5)->get()
                ->map(fn ($x) => ['id' => $x->id, 'type' => 'ticket', 'title' => $x->subject, 'subtitle' => $x->reference.' · '.$x->name, 'url' => '/admin/tickets/'.$x->id])->all();
        }
        if ($user->hasAbility('cms.manage')) {
            $out['services'] = Service::query()->where('title', 'like', $like)->limit(5)->get()
                ->map(fn ($x) => ['id' => $x->id, 'type' => 'service', 'title' => $x->tr('title', $l, true), 'subtitle' => $x->status, 'url' => '/admin/cms/services/'.$x->id])->all();
            $out['posts'] = BlogPost::query()->where('title', 'like', $like)->latest()->limit(5)->get()
                ->map(fn ($x) => ['id' => $x->id, 'type' => 'post', 'title' => $x->tr('title', $l, true), 'subtitle' => $x->status, 'url' => '/admin/cms/blog/'.$x->id])->all();
        }

        return response()->json(['data' => $out]);
    }
}
