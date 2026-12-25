<?php

namespace App\Http\Requests\Team;

use App\Models\TeamMember;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TeamMemberRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'full_name' => [$this->isMethod('post') ? 'required' : 'sometimes', 'string', 'max:190'],
            'user_id' => ['sometimes', 'nullable', 'integer', Rule::exists('users', 'id'),
                Rule::unique('team_members', 'user_id')->ignore($this->route('teamMember'))],
            'job_title' => ['sometimes', 'nullable', 'string', 'max:120'],
            'department' => ['sometimes', Rule::in(TeamMember::DEPARTMENTS)],
            'contract_type' => ['sometimes', Rule::in(TeamMember::CONTRACT_TYPES)],
            'status' => ['sometimes', Rule::in(TeamMember::STATUSES)],
            'email' => ['sometimes', 'nullable', 'email', 'max:190'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:40'],
            'city' => ['sometimes', 'nullable', 'string', 'max:120'],
            'address' => ['sometimes', 'nullable', 'string', 'max:1000'],
            'national_id' => ['sometimes', 'nullable', 'string', 'max:30'],
            'cnss_number' => ['sometimes', 'nullable', 'string', 'max:30'],
            'hire_date' => ['sometimes', 'nullable', 'date'],
            'end_date' => ['sometimes', 'nullable', 'date', 'after_or_equal:hire_date'],
            'pay_amount' => ['sometimes', 'nullable', 'numeric', 'min:0', 'max:99999999'],
            'pay_period' => ['sometimes', Rule::in(TeamMember::PAY_PERIODS)],
            'leave_days_per_year' => ['sometimes', 'numeric', 'min:0', 'max:366'],
            'emergency_contact' => ['sometimes', 'nullable', 'string', 'max:190'],
            'notes' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'project_ids' => ['sometimes', 'array', 'max:100'],
            'project_ids.*' => ['integer', Rule::exists('client_projects', 'id')->whereNull('deleted_at')],
        ];
    }
}
