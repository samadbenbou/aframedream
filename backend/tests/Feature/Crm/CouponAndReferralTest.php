<?php

namespace Tests\Feature\Crm;

use App\Models\Coupon;
use App\Models\Expense;
use App\Models\Lead;
use App\Models\Quotation;
use App\Models\Referral;
use App\Models\Setting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class CouponAndReferralTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    private const ADMIN = '/api/v1/admin';

    public function test_a_coupon_lowers_the_quotation_and_its_vat(): void
    {
        $this->signIn('manager', ['locale' => 'en']);
        $client = $this->client();
        $this->postJson(self::ADMIN.'/coupons', ['code' => ' ete 10 ', 'type' => 'percent', 'value' => 10, 'max_uses' => 1])->assertCreated()->assertJsonPath('data.code', 'ETE10')->assertJsonPath('data.status', 'active');
        $this->postJson(self::ADMIN.'/coupons', ['code' => 'ete10', 'type' => 'percent', 'value' => 101])->assertUnprocessable()->assertJsonValidationErrors(['code', 'value']);

        // Lines 10 000 at 20 % and 4 500 at 10 % (after its own 500 off).
        $body = $this->documentPayload($client, ['coupon_code' => 'ete10']);
        $quote = $this->postJson(self::ADMIN.'/quotations', $body)->assertCreated()
            ->assertJsonPath('data.coupon.discount', '1450.00')->assertJsonPath('data.discount_total', '1950.00')->assertJsonPath('data.tax_total', '2205.00')->assertJsonPath('data.total', '15255.00')
            ->assertJsonPath('data.tax_breakdown.0.base', 4050)->json('data');
        $this->assertStringStartsWith('%PDF', $this->get(self::ADMIN."/quotations/{$quote['id']}/pdf")->assertOk()->getContent());

        // Used once: the same document keeps it, another cannot take it.
        $this->putJson(self::ADMIN."/quotations/{$quote['id']}", ['notes' => 'x'] + $body)->assertOk()->assertJsonPath('data.coupon.code', 'ETE10');
        $this->postJson(self::ADMIN.'/quotations', $body)->assertUnprocessable()->assertJsonValidationErrors('coupon_code');
        $this->assertSame(1, Quotation::count());
        $this->getJson(self::ADMIN.'/coupons')->assertJsonPath('data.0.uses', 1)->assertJsonPath('data.0.status', 'used_up');

        // A changed or refused coupon does not change what was written.
        $coupon = Coupon::first();
        $this->putJson(self::ADMIN."/coupons/{$coupon->id}", ['code' => 'ETE10', 'type' => 'percent', 'value' => 50, 'is_active' => false])->assertOk();
        $this->deleteJson(self::ADMIN."/coupons/{$coupon->id}")->assertConflict();
        $this->postJson(self::ADMIN."/quotations/{$quote['id']}/convert")->assertCreated()->assertJsonPath('data.total', '15255.00')->assertJsonPath('data.coupon.value', '10.00');
        $this->getJson(self::ADMIN.'/coupons')->assertJsonPath('data.0.uses', 1);
        $this->putJson(self::ADMIN.'/quotations/'.$this->postJson(self::ADMIN.'/quotations', $this->documentPayload($client))->json('data.id'), ['coupon_code' => null] + $body)->assertOk()->assertJsonPath('data.coupon', null);
    }

    public function test_an_amount_coupon_and_its_limits(): void
    {
        $this->signIn('manager', ['locale' => 'en']);
        $client = $this->client();
        $make = fn (array $x) => Coupon::create($x + ['type' => 'amount', 'value' => 99999, 'currency' => 'MAD']);
        $make(['code' => 'BIG']);
        $make(['code' => 'LATE', 'ends_on' => '2020-01-01']);
        $make(['code' => 'SOON', 'starts_on' => '2090-01-01']);
        $make(['code' => 'EUROS', 'currency' => 'EUR']);
        $make(['code' => 'OTHER', 'client_id' => $this->client()->id]);
        $this->postJson(self::ADMIN.'/quotations', $this->documentPayload($client, ['coupon_code' => 'BIG']))->assertCreated()->assertJsonPath('data.total', '0.00')->assertJsonPath('data.tax_total', '0.00');
        $check = fn (string $code) => $this->getJson(self::ADMIN."/coupons/check?code=$code&currency=MAD&date=2026-12-25&client_id={$client->id}");
        $check('big')->assertOk()->assertJsonPath('data.type', 'amount');
        foreach (['LATE', 'SOON', 'EUROS', 'OTHER', 'NOPE'] as $code) {
            $check($code)->assertUnprocessable();
        }
    }

    public function test_a_recommendation_is_followed_and_rewarded(): void
    {
        $user = $this->signIn('manager', ['locale' => 'en']);
        Setting::put('referrals.reward', 1500, 'documents', false, false);
        $client = $this->client(['name' => 'Salma Idrissi', 'company_name' => null, 'email' => 'salma@example.com']);
        $code = $this->postJson(self::ADMIN."/clients/{$client->id}/referral-code")->assertOk()->json('data.referral_code');
        $this->assertMatchesRegularExpression('/^SALMA-[A-Z0-9]{4}$/', $code);
        $this->postJson(self::ADMIN."/clients/{$client->id}/referral-code")->assertJsonPath('data.referral_code', $code);

        $this->postJson('/api/v1/leads', $this->leadPayload(['email' => 'salma@example.com', 'code' => $code]))->assertCreated();
        $this->assertSame(0, Referral::count()); // not for oneself
        $this->postJson('/api/v1/leads', $this->leadPayload(['code' => strtolower($code)]))->assertCreated();
        $lead = Lead::latest('id')->first();
        $this->getJson(self::ADMIN."/leads/{$lead->id}")->assertJsonPath('data.code.kind', 'referral')->assertJsonPath('data.code.client.id', $client->id);
        $r = Referral::firstOrFail();
        $pay = ['reward' => 1500, 'currency' => 'MAD', 'paid_on' => now(config('site.timezone'))->toDateString(), 'method' => 'cash', 'add_expense' => true];
        $this->postJson(self::ADMIN."/referrals/{$r->id}/pay", $pay)->assertConflict();

        $this->putJson(self::ADMIN."/leads/{$lead->id}", ['status' => 'won'])->assertOk();
        $this->assertContains('Reward owed to Salma Idrissi', $user->notifications->pluck('data.title'));
        $this->getJson(self::ADMIN.'/referrals')->assertJsonPath('data.0.status', 'earned')->assertJsonPath('owed.0.total', '1500.00');
        $this->postJson(self::ADMIN."/referrals/{$r->id}/pay", $pay)->assertOk()->assertJsonPath('data.status', 'paid');
        $this->assertSame('1500.00', Expense::firstOrFail()->total);
        $this->putJson(self::ADMIN."/leads/{$lead->id}", ['status' => 'lost'])->assertOk();
        $this->assertSame('paid', $r->fresh()->status);
        $this->actingAs($this->staff('accountant'))->postJson(self::ADMIN."/referrals/{$r->id}/pay", $pay)->assertForbidden();
    }

    public function test_client_sheet_and_matches(): void
    {
        $this->signIn('manager');
        $client = $this->client(['phone' => '06 12-34.56 78', 'email' => 'a@example.com']);
        $this->client(['phone' => '0699999999', 'email' => null]);
        $this->getJson(self::ADMIN.'/clients/matches?phone='.urlencode('+212 612345678'))->assertOk()->assertJsonCount(1, 'data')->assertJsonPath('data.0.id', $client->id);
        $this->getJson(self::ADMIN.'/clients/matches')->assertJsonCount(0, 'data');
        $this->postJson(self::ADMIN.'/quotations', $this->documentPayload($client))->assertCreated();
        foreach (['fr', 'ar'] as $l) {
            $this->actingAs($this->staff('sales', ['locale' => $l]));
            $this->assertStringStartsWith('%PDF', $this->get(self::ADMIN."/clients/{$client->id}/pdf")->assertOk()->getContent());
        }
    }
}
