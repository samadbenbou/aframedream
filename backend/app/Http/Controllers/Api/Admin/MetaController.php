<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Erp\DocumentRequest;
use App\Models\CalendarEvent;
use App\Models\ClientProject;
use App\Models\Contract;
use App\Models\Expense;
use App\Models\Faq;
use App\Models\GalleryItem;
use App\Models\Invoice;
use App\Models\Lead;
use App\Models\LeaveRequest;
use App\Models\Payment;
use App\Models\Quotation;
use App\Models\Service;
use App\Models\Setting;
use App\Models\Supplier;
use App\Models\SupplierInvoice;
use App\Models\Task;
use App\Models\TeamDocument;
use App\Models\TeamMember;
use App\Models\Ticket;
use App\Models\User;
use App\Services\Assistant\AssistantGateway;
use App\Services\Countries;
use App\Services\OptionLabels;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Enumerations and option lists for dashboard forms. */
class MetaController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        $l = $request->user()->locale ?: 'fr';

        return response()->json(['data' => [
            'roles' => User::ROLES,
            'abilities' => config('permissions.abilities'),
            'role_abilities' => config('permissions.roles'),
            'lead' => ['types' => Lead::TYPES, 'sources' => Lead::SOURCES, 'statuses' => Lead::STATUSES],
            'planning' => ['event_types' => CalendarEvent::TYPES, 'task_statuses' => Task::STATUSES, 'priorities' => Task::PRIORITIES],
            'hr' => ['leave_types' => LeaveRequest::TYPES, 'leave_statuses' => LeaveRequest::STATUSES, 'document_types' => TeamDocument::TYPES],
            'expense' => ['categories' => Expense::categories(), 'statuses' => Expense::STATUSES],
            'contract' => ['kinds' => Contract::kindsFor($request->user(), true), 'statuses' => Contract::STATUSES],
            'ticket' => ['categories' => Ticket::CATEGORIES, 'statuses' => Ticket::STATUSES],
            'client_project_statuses' => ClientProject::STATUSES,
            'quotation_statuses' => Quotation::STATUSES,
            'invoice_statuses' => Invoice::STATUSES,
            'payment_methods' => Payment::METHODS,
            'supplier_categories' => Supplier::CATEGORIES,
            'supplier_invoice_statuses' => SupplierInvoice::STATUSES,
            'team' => [
                'departments' => TeamMember::DEPARTMENTS, 'contract_types' => TeamMember::CONTRACT_TYPES,
                'statuses' => TeamMember::STATUSES, 'pay_periods' => TeamMember::PAY_PERIODS,
            ],
            'assistant' => AssistantGateway::enabled(),
            'units' => DocumentRequest::UNITS,
            'tax_rates' => [0, 7, 10, 14, 20],
            'currencies' => DocumentRequest::CURRENCIES,
            'faq_contexts' => Faq::CONTEXTS,
            'gallery_categories' => GalleryItem::CATEGORIES,
            'collections' => config('cms.collections'),
            'pages' => config('cms.pages'),
            'locales' => config('site.locales'),
            'countries' => Countries::list($l),
            'services' => Service::query()->orderBy('sort_order')->get()->map(fn (Service $s) => ['id' => $s->id, 'title' => $s->tr('title', $l, true)])->values(),
            'users' => User::query()->where('is_active', true)->orderBy('name')->with('teamMember')->get(['id', 'name', 'role', 'avatar_path'])
                ->map(fn (User $u) => ['id' => $u->id, 'name' => $u->name, 'role' => $u->role, 'avatar_url' => $u->avatar_url]),
            'budget_options' => OptionLabels::options('budget_options', $l),
            'contact_budget_options' => OptionLabels::options('contact_budget_options', $l),
            'investment_interests' => OptionLabels::options('investment_interests', $l),
            'defaults' => [
                'currency' => (string) Setting::get('documents.currency', 'MAD'),
                'tax_rate' => (float) Setting::get('documents.tax_rate', 20),
                'quote_validity_days' => (int) Setting::get('documents.quote_validity_days', 30),
                'payment_terms_days' => (int) Setting::get('documents.payment_terms_days', 30),
            ],
            'labels' => [
                'sources' => __('afd.sources', [], $l),
                'lead_statuses' => __('afd.lead_statuses', [], $l),
                'lead_types' => __('afd.lead_types', [], $l),
                'quotation_statuses' => __('afd.quotation_statuses', [], $l),
                'invoice_statuses' => __('afd.invoice_statuses', [], $l),
                'payment_methods' => __('afd.payment_methods', [], $l),
                'units' => __('afd.units', [], $l),
            ],
        ]]);
    }
}
