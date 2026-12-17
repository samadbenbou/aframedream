<?php

namespace App\Http\Requests\Crm;

use App\Models\ClientProject;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ClientProjectRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $req = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'client_id' => [$req, 'integer', Rule::exists('clients', 'id')->whereNull('deleted_at')],
            'service_id' => ['sometimes', 'nullable', 'integer', Rule::exists('services', 'id')],
            'manager_id' => ['sometimes', 'nullable', 'integer', Rule::exists('users', 'id')],
            'name' => [$req, 'string', 'max:190'],
            'location' => ['sometimes', 'nullable', 'string', 'max:190'],
            'status' => ['sometimes', Rule::in(ClientProject::STATUSES)],
            'start_date' => ['sometimes', 'nullable', 'date'],
            'end_date' => ['sometimes', 'nullable', 'date', 'after_or_equal:start_date'],
            'budget' => ['sometimes', 'nullable', 'numeric', 'min:0', 'max:999999999999'],
            'currency' => ['sometimes', Rule::in(['MAD', 'EUR', 'USD'])],
            'progress' => ['sometimes', 'integer', 'min:0', 'max:100'],
            'description' => ['sometimes', 'nullable', 'string', 'max:5000'],
        ];
    }
}
