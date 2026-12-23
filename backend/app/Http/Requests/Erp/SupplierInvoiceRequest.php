<?php

namespace App\Http\Requests\Erp;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SupplierInvoiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'supplier_id' => ['required', 'integer', Rule::exists('suppliers', 'id')->whereNull('deleted_at')],
            'client_project_id' => ['nullable', 'integer', Rule::exists('client_projects', 'id')->whereNull('deleted_at')],
            // The same supplier invoice must not be entered (and paid) twice.
            'supplier_number' => ['required', 'string', 'max:60', Rule::unique('supplier_invoices', 'supplier_number')
                ->where('supplier_id', $this->integer('supplier_id'))->whereNull('deleted_at')->whereNot('status', 'cancelled')
                ->ignore($this->route('supplierInvoice'))],
            'subject' => ['nullable', 'string', 'max:255'],
            'currency' => ['required', Rule::in(DocumentRequest::CURRENCIES)],
            'issue_date' => ['required', 'date'],
            'due_date' => ['nullable', 'date', 'after_or_equal:issue_date'],
            'subtotal' => ['required', 'numeric', 'gt:0', 'max:9999999999'],
            'tax_total' => ['required', 'numeric', 'min:0', 'max:9999999999'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ];
    }

    public function messages(): array
    {
        return ['supplier_number.unique' => __('afd.messages.supplier_invoice_duplicate', [], $this->user()->locale ?: 'fr')];
    }
}
