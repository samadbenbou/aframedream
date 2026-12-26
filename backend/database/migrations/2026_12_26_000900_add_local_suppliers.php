<?php

use App\Models\Supplier;
use App\Models\User;
use Illuminate\Database\Migrations\Migration;

/** Adds the solar, pool, wood and plant suppliers found around Marrakech to the supplier list of an existing site. */
return new class extends Migration
{
    public function up(): void
    {
        if (! User::query()->exists()) {
            return; // new installation: its supplier list starts empty
        }
        $known = Supplier::withTrashed()->pluck('name')->map(fn (string $name) => mb_strtolower($name))->flip();
        foreach (require database_path('data/local_suppliers.php') as $row) {
            if ($known->has(mb_strtolower($row[1]))) {
                continue;
            }
            Supplier::query()->create([
                'category' => $row[0],
                'name' => $row[1],
                'contact_name' => $row['contact'] ?? null,
                'phone' => $row['phone'] ?? null,
                'email' => $row['email'] ?? null,
                'country' => 'MA',
                'city' => $row['city'] ?? 'Marrakech',
                'address' => $row['address'] ?? null,
                'ice' => $row['ice'] ?? null,
                'notes' => implode("\n", array_filter([
                    $row['info'],
                    $row['more'] ?? null,
                    isset($row['phone']) ? null : 'Aucun téléphone publié : passer sur place.',
                    'Pas encore contacté : prix et délai de paiement à convenir.',
                    "Source (26/12/2026) : {$row['source']}",
                ])),
            ]);
        }
    }

    /** Kept: the team may already have changed these suppliers or recorded invoices for them. */
    public function down(): void {}
};
