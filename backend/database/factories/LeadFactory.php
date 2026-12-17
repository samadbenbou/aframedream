<?php

namespace Database\Factories;

use App\Models\Lead;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Lead>
 */
class LeadFactory extends Factory
{
    protected $model = Lead::class;

    public function definition(): array
    {
        return [
            'type' => 'client',
            'source' => 'contact_form',
            'status' => 'new',
            'full_name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'phone' => '+212600'.fake()->numerify('######'),
            'country' => 'MA',
            'locale' => 'fr',
            'message' => fake()->sentence(12),
            'consent_at' => now(),
            'privacy_version' => '2026-12',
        ];
    }

    public function investor(): static
    {
        return $this->state(fn () => ['type' => 'investor', 'source' => 'investment_guide']);
    }
}
