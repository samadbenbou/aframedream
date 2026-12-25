<?php

namespace App\Http\Requests\Leads;

use App\Support\Locales;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Public lead capture: contact form, quote request, meeting request, investment enquiry. */
class StoreLeadRequest extends FormRequest
{
    public const SOURCES = ['contact_form', 'quote_request', 'meeting_request', 'investment_contact'];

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
            return []; // honeypot filled → handled as silent success by the controller
        }

        return [
            'source' => ['required', Rule::in(self::SOURCES)],
            'full_name' => ['required', 'string', 'min:2', 'max:120'],
            'email' => ['required', 'email:rfc', 'max:190'],
            'phone' => ['nullable', 'required_unless:source,contact_form', 'string', 'min:6', 'max:40', 'regex:/^[0-9+()\-.\s]+$/'],
            'country' => ['nullable', 'string', 'size:2', 'alpha'],
            'city' => ['nullable', 'string', 'max:120'],
            'service_id' => ['nullable', 'integer', Rule::exists('services', 'id')],
            'project_location' => ['nullable', 'string', 'max:255'],
            'budget_range' => ['nullable', 'string', 'max:40'],
            'investment_interest' => ['nullable', 'string', 'max:60'],
            'message' => ['nullable', 'required_if:source,contact_form', 'string', 'max:5000'],
            'preferred_meeting_at' => ['nullable', 'date', 'after:now'],
            'locale' => ['nullable', Rule::in(Locales::ALL)],
            'consent' => ['accepted'],
            'privacy_version' => ['required', 'string', 'max:20'],
            'page_url' => ['nullable', 'string', 'max:500'],
            'utm' => ['nullable', 'array'],
            'code' => ['nullable', 'string', 'max:60'],
            'website' => ['nullable', 'prohibited'],
        ];
    }
}
