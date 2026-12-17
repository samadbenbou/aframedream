<?php

namespace Database\Factories;

use App\Models\Client;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Client>
 */
class ClientFactory extends Factory
{
    protected $model = Client::class;

    public function definition(): array
    {
        return [
            'type' => 'individual',
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'phone' => '+212600'.fake()->numerify('######'),
            'country' => 'MA',
            'city' => 'Marrakech',
            'locale' => 'fr',
        ];
    }

    public function company(): static
    {
        return $this->state(fn () => ['type' => 'company', 'company_name' => fake()->company(), 'ice' => fake()->numerify('###############')]);
    }
}
