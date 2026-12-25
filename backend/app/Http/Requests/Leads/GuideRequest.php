<?php

namespace App\Http\Requests\Leads;

use App\Support\Locales;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class GuideRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function isSpam(): bool
    {
        return filled($this->input('website'));
    }

    public function rules(): array
    {
        if ($this->isSpam()) {
            return [];
        }

        return [
            'full_name' => ['required', 'string', 'min:2', 'max:120'],
            'email' => ['required', 'email:rfc', 'max:190'],
            'phone' => ['required', 'string', 'min:6', 'max:40', 'regex:/^[0-9+()\-.\s]+$/'],
            'country' => ['required', 'string', 'size:2', 'alpha'],
            'locale' => ['required', Rule::in(Locales::ALL)],
            'budget_range' => ['nullable', 'string', 'max:40'],
            'investment_interest' => ['nullable', 'string', 'max:60'],
            'message' => ['nullable', 'string', 'max:5000'],
            'consent' => ['accepted'],
            'privacy_version' => ['required', 'string', 'max:20'],
            'send_email' => ['nullable', 'boolean'],
            'page_url' => ['nullable', 'string', 'max:500'],
            'utm' => ['nullable', 'array'],
            'code' => ['nullable', 'string', 'max:60'],
            'website' => ['nullable', 'prohibited'],
        ];
    }
}
