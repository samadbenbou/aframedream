<?php

namespace App\Http\Requests\Crm;

use App\Models\Lead;
use App\Support\Locales;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Staff create / update of a lead. On update every field is optional (partial updates). */
class LeadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $req = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'type' => ['sometimes', Rule::in(Lead::TYPES)],
            'source' => [$this->isMethod('post') ? 'sometimes' : 'prohibited', Rule::in(Lead::SOURCES)],
            'status' => ['sometimes', Rule::in(Lead::STATUSES)],
            'full_name' => [$req, 'string', 'max:120'],
            'email' => [$req, 'email', 'max:190'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:40'],
            'country' => ['sometimes', 'nullable', 'string', 'size:2'],
            'city' => ['sometimes', 'nullable', 'string', 'max:120'],
            'locale' => ['sometimes', Rule::in(Locales::ALL)],
            'service_id' => ['sometimes', 'nullable', 'integer', Rule::exists('services', 'id')],
            'project_location' => ['sometimes', 'nullable', 'string', 'max:255'],
            'budget_range' => ['sometimes', 'nullable', 'string', 'max:40'],
            'investment_interest' => ['sometimes', 'nullable', 'string', 'max:60'],
            'message' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'preferred_meeting_at' => ['sometimes', 'nullable', 'date'],
            'assigned_to' => ['sometimes', 'nullable', 'integer', Rule::exists('users', 'id')],
            'client_id' => ['sometimes', 'nullable', 'integer', Rule::exists('clients', 'id')],
            'meta' => ['sometimes', 'nullable', 'array'],
        ];
    }
}
