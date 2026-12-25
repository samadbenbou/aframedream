<?php

namespace App\Http\Requests\Erp;

use App\Support\Locales;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Shared validation for quotations and invoices (header + line items). */
class DocumentRequest extends FormRequest
{
    public const UNITS = ['u', 'm2', 'm3', 'ml', 'kg', 'h', 'day', 'lot', 'forfait'];

    public const CURRENCIES = ['MAD', 'EUR', 'USD'];

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $isInvoice = str_contains($this->path(), 'invoices');

        return [
            'client_id' => ['required', 'integer', Rule::exists('clients', 'id')->whereNull('deleted_at')],
            'lead_id' => ['nullable', 'integer', Rule::exists('leads', 'id')],
            'client_project_id' => ['nullable', 'integer', Rule::exists('client_projects', 'id')],
            'locale' => ['required', Rule::in(Locales::ALL)],
            'currency' => ['required', Rule::in(self::CURRENCIES)],
            'issue_date' => ['required', 'date'],
            'valid_until' => [$isInvoice ? 'prohibited' : 'nullable', 'date', 'after_or_equal:issue_date'],
            'due_date' => [$isInvoice ? 'nullable' : 'prohibited', 'date', 'after_or_equal:issue_date'],
            'coupon_code' => ['sometimes', 'nullable', 'string', 'max:40'],
            'subject' => ['nullable', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:5000'],
            'terms' => ['nullable', 'string', 'max:5000'],
            'items' => ['required', 'array', 'min:1', 'max:200'],
            'items.*.description' => ['required', 'string', 'max:255'],
            'items.*.details' => ['nullable', 'string', 'max:2000'],
            'items.*.quantity' => ['required', 'numeric', 'gt:0', 'max:99999999'],
            'items.*.unit' => ['required', Rule::in(self::UNITS)],
            'items.*.unit_price' => ['required', 'numeric', 'min:0', 'max:9999999999'],
            'items.*.discount_percent' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'items.*.tax_rate' => ['required', 'numeric', 'min:0', 'max:100'],
        ];
    }
}
