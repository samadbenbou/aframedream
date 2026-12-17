<?php

namespace Tests\Concerns;

use App\Models\Client;
use App\Models\CollectionItem;
use App\Models\InvestmentGuide;
use App\Models\User;
use App\Services\OptionLabels;
use Database\Factories\ClientFactory;
use Illuminate\Support\Facades\Storage;

/** Shared helpers for workstream B feature tests (staff accounts, payloads, guide fixtures). */
trait InteractsWithBackOffice
{
    protected function staff(string $role = 'admin', array $attributes = []): User
    {
        return User::factory()->role($role)->create($attributes);
    }

    protected function signIn(string $role = 'admin', array $attributes = []): User
    {
        $user = $this->staff($role, $attributes);
        $this->actingAs($user);

        return $user;
    }

    protected function client(array $attributes = []): Client
    {
        return ClientFactory::new()->create($attributes);
    }

    protected function leadPayload(array $overrides = []): array
    {
        return array_merge([
            'source' => 'quote_request',
            'full_name' => 'Yasmine El Idrissi',
            'email' => 'yasmine@example.com',
            'phone' => '+212 600 112 233',
            'country' => 'ma',
            'city' => 'Marrakech',
            'message' => 'Bonjour, je souhaite un devis pour une cabane A-frame.',
            'budget_range' => 'b2',
            'locale' => 'fr',
            'consent' => true,
            'privacy_version' => '2026-12',
        ], $overrides);
    }

    protected function guidePayload(array $overrides = []): array
    {
        return array_merge([
            'full_name' => 'Karim Investor',
            'email' => 'karim@example.com',
            'phone' => '+33 6 12 34 56 78',
            'country' => 'FR',
            'locale' => 'fr',
            'budget_range' => 'inv2',
            'consent' => true,
            'privacy_version' => '2026-12',
        ], $overrides);
    }

    /** Two line items: 10 m² × 1 000 at 20 % and a 5 000 forfait at 10 % with a 10 % discount. */
    protected function documentPayload(Client $client, array $overrides = []): array
    {
        return array_merge([
            'client_id' => $client->id,
            'locale' => 'fr',
            'currency' => 'MAD',
            'issue_date' => now()->toDateString(),
            'subject' => 'Cabane A-frame — lot gros œuvre',
            'notes' => "Acompte de 30 % à la commande.\nSolde à la livraison.",
            'items' => [
                ['description' => 'Plancher bois massif', 'quantity' => 10, 'unit' => 'm2', 'unit_price' => 1000, 'tax_rate' => 20],
                ['description' => 'Étude technique', 'quantity' => 1, 'unit' => 'forfait', 'unit_price' => 5000, 'discount_percent' => 10, 'tax_rate' => 10],
            ],
        ], $overrides);
    }

    protected function seedBudgetOptions(): void
    {
        CollectionItem::create(['group' => 'contact_budget_options', 'title' => ['fr' => '250 000 – 500 000 MAD', 'en' => 'MAD 250,000 – 500,000'], 'data' => ['value' => 'b2'], 'sort_order' => 2]);
        CollectionItem::create(['group' => 'budget_options', 'title' => ['fr' => '1 – 3 M MAD', 'en' => 'MAD 1–3 M', 'ar' => '1 – 3 مليون درهم'], 'data' => ['value' => 'inv2'], 'sort_order' => 2]);
        OptionLabels::flush();
    }

    protected function fakeGuide(string $locale = 'fr', array $attributes = []): InvestmentGuide
    {
        $path = "guides/{$locale}/test-guide-{$locale}-".uniqid().'.pdf';
        Storage::disk('local')->put($path, "%PDF-1.4\n% test guide {$locale}\n%%EOF\n");

        return InvestmentGuide::create(array_merge([
            'locale' => $locale,
            'title' => 'Investment Guide '.strtoupper($locale),
            'version' => '2026.12',
            'file_path' => $path,
            'original_name' => "guide-{$locale}.pdf",
            'size' => Storage::disk('local')->size($path),
            'is_active' => true,
        ], $attributes));
    }
}
