<?php

namespace App\Http\Requests\Planning;

use App\Services\Sanitizer;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/** Rules shared by calendar events and tasks. */
abstract class PlanningRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true; // ability:planning.use on the route, record access in the controllers
    }

    /** Linking to CRM records needs access to them; without it an existing link stays as it is. */
    protected function linkRules(): array
    {
        $rules = [];
        foreach (['client_id' => 'clients', 'lead_id' => 'leads', 'client_project_id' => 'client_projects'] as $field => $table) {
            $rules[$field] = $this->user()->hasAbility('crm.view')
                ? ['sometimes', 'nullable', 'integer', Rule::exists($table, 'id')->whereNull('deleted_at')]
                : ['exclude'];
        }

        return $rules;
    }

    /** Validated data with the free text cleaned. */
    protected function cleaned(array $lines): array
    {
        $data = $this->validated();
        foreach ($lines as $f) {
            if (array_key_exists($f, $data)) {
                $data[$f] = Sanitizer::text($data[$f], 190);
            }
        }
        if (array_key_exists('description', $data)) {
            $data['description'] = Sanitizer::text($data['description'], 5000, true);
        }

        return $data;
    }
}
