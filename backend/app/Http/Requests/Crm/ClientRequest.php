<?php

namespace App\Http\Requests\Crm;

use App\Support\Locales;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ClientRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $req = $this->isMethod('post') ? 'required' : 'sometimes';

        return [
            'type' => ['sometimes', Rule::in(['individual', 'company'])],
            'name' => [$req, 'string', 'max:190'],
            'company_name' => ['sometimes', 'nullable', 'string', 'max:190'],
            'email' => ['sometimes', 'nullable', 'email', 'max:190'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:40'],
            'country' => ['sometimes', 'nullable', 'string', 'size:2'],
            'city' => ['sometimes', 'nullable', 'string', 'max:120'],
            'address' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'ice' => ['sometimes', 'nullable', 'string', 'max:30'],
            'tax_id' => ['sometimes', 'nullable', 'string', 'max:40'],
            'locale' => ['sometimes', Rule::in(Locales::ALL)],
            'notes' => ['sometimes', 'nullable', 'string', 'max:5000'],
        ];
    }
}
