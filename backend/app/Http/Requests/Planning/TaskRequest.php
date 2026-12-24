<?php

namespace App\Http\Requests\Planning;

use App\Models\Task;
use Illuminate\Validation\Rule;

class TaskRequest extends PlanningRequest
{
    public function rules(): array
    {
        return [
            'title' => [$this->isMethod('post') ? 'required' : 'sometimes', 'string', 'max:190'],
            'description' => ['sometimes', 'nullable', 'string', 'max:5000'],
            'status' => ['sometimes', Rule::in(Task::STATUSES)],
            'priority' => ['sometimes', Rule::in(Task::PRIORITIES)],
            'due_date' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'assigned_to' => ['sometimes', 'nullable', 'integer', Rule::exists('users', 'id')],
        ] + $this->linkRules();
    }

    public function attributesToSave(): array
    {
        return $this->cleaned(['title']);
    }
}
