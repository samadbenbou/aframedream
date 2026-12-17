<?php

namespace Database\Factories;

use App\Models\Client;
use App\Models\Quotation;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Quotation>
 */
class QuotationFactory extends Factory
{
    protected $model = Quotation::class;

    public function definition(): array
    {
        return [
            'client_id' => fn () => ClientFactory::new()->create()->id,
            'locale' => 'fr',
            'currency' => 'MAD',
            'status' => 'draft',
            'issue_date' => now()->toDateString(),
            'valid_until' => now()->addDays(30)->toDateString(),
            'subject' => 'Cabane A-frame 2 chambres',
        ];
    }

    public function forClient(Client $client): static
    {
        return $this->state(fn () => ['client_id' => $client->id]);
    }
}
