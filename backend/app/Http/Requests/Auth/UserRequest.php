<?php

namespace App\Http\Requests\Auth;

use App\Models\User;
use App\Support\Locales;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class UserRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $creating = $this->isMethod('post');
        $user = $this->route('user');

        return [
            'name' => [$creating ? 'required' : 'sometimes', 'string', 'max:120'],
            'email' => [$creating ? 'required' : 'sometimes', 'email', 'max:190', Rule::unique('users', 'email')->ignore($user?->id)],
            'role' => [$creating ? 'required' : 'sometimes', Rule::in(User::ROLES)],
            'phone' => ['sometimes', 'nullable', 'string', 'max:40'],
            'job_title' => ['sometimes', 'nullable', 'string', 'max:120'],
            'locale' => ['sometimes', Rule::in(Locales::ALL)],
            'is_active' => ['sometimes', 'boolean'],
            'notify_new_leads' => ['sometimes', 'boolean'],
            'password' => [$creating ? 'required' : 'sometimes', 'nullable', 'string', Password::min(10)->letters()->numbers()],
        ];
    }
}
