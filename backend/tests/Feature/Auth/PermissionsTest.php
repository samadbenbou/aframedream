<?php

namespace Tests\Feature\Auth;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class PermissionsTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    /** Endpoint → roles that may call it (others must get 403). */
    public static function matrix(): array
    {
        return [
            'dashboard' => ['GET', '/api/v1/admin/dashboard', ['admin', 'manager', 'sales', 'marketing', 'accountant', 'hr', 'editor']],
            'calendar' => ['GET', '/api/v1/admin/calendar?from=2026-12-01&to=2026-12-31', ['admin', 'manager', 'sales', 'marketing', 'accountant', 'hr', 'editor']],
            'tasks' => ['GET', '/api/v1/admin/tasks', ['admin', 'manager', 'sales', 'marketing', 'accountant', 'hr', 'editor']],
            'staff threads' => ['GET', '/api/v1/admin/staff-threads', ['admin', 'manager', 'sales', 'marketing', 'accountant', 'hr', 'editor']],
            'leave' => ['GET', '/api/v1/admin/leave-requests', ['admin', 'manager', 'accountant', 'hr']],
            'contracts' => ['GET', '/api/v1/admin/contracts', ['admin', 'manager', 'sales', 'accountant', 'hr']],
            'tickets' => ['GET', '/api/v1/admin/tickets', ['admin', 'manager', 'sales']],
            'leads list' => ['GET', '/api/v1/admin/leads', ['admin', 'manager', 'sales', 'marketing', 'accountant']],
            'leads export' => ['GET', '/api/v1/admin/leads/export', ['admin', 'manager', 'sales', 'marketing']],
            'clients list' => ['GET', '/api/v1/admin/clients', ['admin', 'manager', 'sales', 'marketing', 'accountant']],
            'quotations list' => ['GET', '/api/v1/admin/quotations', ['admin', 'manager', 'sales', 'accountant']],
            'invoices list' => ['GET', '/api/v1/admin/invoices', ['admin', 'manager', 'sales', 'accountant']],
            'suppliers list' => ['GET', '/api/v1/admin/suppliers', ['admin', 'manager', 'sales', 'accountant']],
            'supplier invoices list' => ['GET', '/api/v1/admin/supplier-invoices', ['admin', 'manager', 'sales', 'accountant']],
            'expenses' => ['GET', '/api/v1/admin/expenses', ['admin', 'manager', 'accountant']],
            'accounting' => ['GET', '/api/v1/admin/accounting?from=2026-01-01&to=2026-12-31', ['admin', 'manager', 'accountant']],
            'team list' => ['GET', '/api/v1/admin/team-members', ['admin', 'manager', 'accountant', 'hr']],
            'guides' => ['GET', '/api/v1/admin/investment-guides', ['admin', 'manager', 'sales', 'marketing', 'editor']],
            'guide stats' => ['GET', '/api/v1/admin/investment-guides-stats', ['admin', 'manager', 'sales', 'marketing', 'editor']],
            'conversations' => ['GET', '/api/v1/admin/conversations', ['admin', 'manager', 'sales', 'marketing']],
            'users' => ['GET', '/api/v1/admin/users', ['admin']],
        ];
    }

    /** @dataProvider matrix */
    public function test_role_matrix(string $method, string $uri, array $allowed): void
    {
        foreach (['admin', 'manager', 'sales', 'marketing', 'accountant', 'hr', 'editor'] as $role) {
            $this->actingAs($this->staff($role));
            $status = $this->json($method, $uri)->baseResponse->getStatusCode();
            if (in_array($role, $allowed, true)) {
                $this->assertSame(200, $status, "$role should access $uri");
            } else {
                $this->assertSame(403, $status, "$role must not access $uri");
            }
        }
    }

    public function test_guests_get_401_on_admin_endpoints(): void
    {
        $this->getJson('/api/v1/admin/leads')->assertUnauthorized();
        $this->getJson('/api/v1/admin/dashboard')->assertUnauthorized();
    }

    public function test_accountant_cannot_modify_crm_but_can_manage_invoices(): void
    {
        $this->signIn('accountant');
        $client = $this->client();
        $this->postJson('/api/v1/admin/clients', ['name' => 'X', 'type' => 'individual'])->assertForbidden();
        $this->postJson('/api/v1/admin/invoices', $this->documentPayload($client))->assertCreated();
    }

    public function test_marketing_writes_content_but_cannot_change_clients(): void
    {
        $this->signIn('marketing');
        $this->getJson('/api/v1/admin/faqs')->assertOk();
        $this->postJson('/api/v1/admin/clients', ['name' => 'X', 'type' => 'individual'])->assertForbidden();
    }

    public function test_sales_cannot_convert_a_quotation_to_an_invoice(): void
    {
        $this->signIn('sales');
        $client = $this->client();
        $id = $this->postJson('/api/v1/admin/quotations', $this->documentPayload($client))->assertCreated()->json('data.id');
        $this->postJson("/api/v1/admin/quotations/$id/convert")->assertForbidden();
    }

    public function test_meta_lists_units_tax_rates_currencies_and_countries(): void
    {
        $this->signIn('editor');
        $this->getJson('/api/v1/admin/meta?locale=en')->assertOk()
            ->assertJsonPath('data.units', ['u', 'm2', 'm3', 'ml', 'kg', 'h', 'day', 'lot', 'forfait'])
            ->assertJsonPath('data.tax_rates', [0, 7, 10, 14, 20])
            ->assertJsonPath('data.currencies', ['MAD', 'EUR', 'USD'])
            ->assertJsonFragment(['code' => 'MA']);
    }
}
