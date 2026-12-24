<?php

namespace App\Http\Requests\Planning;

use App\Models\CalendarEvent;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;

/** The form always sends the whole event. Times carry their offset; all-day events are plain dates. */
class CalendarEventRequest extends PlanningRequest
{
    public function rules(): array
    {
        $when = $this->boolean('all_day') ? 'date_format:Y-m-d' : 'date';

        return [
            'title' => ['required', 'string', 'max:190'],
            'type' => ['required', Rule::in(CalendarEvent::TYPES)],
            'all_day' => ['required', 'boolean'],
            'starts_at' => ['required', $when, 'after:2000-01-01', 'before:2100-01-01'],
            'ends_at' => ['required', $when, 'after_or_equal:starts_at', 'before:2100-01-01'],
            'location' => ['nullable', 'string', 'max:190'],
            'description' => ['nullable', 'string', 'max:5000'],
            'is_private' => ['sometimes', 'boolean'],
            'reminder_minutes' => ['nullable', 'integer', 'min:0', 'max:43200'],
            'participant_ids' => ['sometimes', 'array', 'max:100'],
            'participant_ids.*' => ['integer', Rule::exists('users', 'id')],
        ] + $this->linkRules();
    }

    public function attributesToSave(): array
    {
        $data = $this->cleaned(['title', 'location']);
        unset($data['participant_ids']);
        foreach (['starts_at', 'ends_at'] as $f) {
            $data[$f] = Carbon::parse($data[$f])->utc();
        }

        return $data;
    }

    /** @return array<int>|null */
    public function participantIds(): ?array
    {
        $ids = $this->validated('participant_ids');

        return $ids === null ? null : array_values(array_unique(array_map('intval', $ids)));
    }
}
