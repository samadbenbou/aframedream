<?php

namespace Tests\Feature\Planning;

use App\Models\CalendarEvent;
use App\Models\Lead;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class CalendarTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    private const URL = '/api/v1/admin/calendar-events';

    private const JANUARY = '/api/v1/admin/calendar?from=2027-01-01&to=2027-01-31';

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo('2027-01-10 08:00:00');
    }

    private function payload(array $overrides = []): array
    {
        return $overrides + [
            'title' => 'Site visit', 'type' => 'site_visit', 'all_day' => false,
            'starts_at' => '2027-01-12T10:00:00+01:00', 'ends_at' => '2027-01-12T11:30:00+01:00',
        ];
    }

    private function told(User $user): array
    {
        return $user->notifications()->oldest()->get()->pluck('data.title')->all();
    }

    public function test_an_event_is_stored_in_utc_and_participants_are_told(): void
    {
        $me = $this->signIn('sales');
        $guest = $this->staff('editor', ['locale' => 'en']);
        $id = $this->postJson(self::URL, $this->payload(['participant_ids' => [$me->id, $guest->id], 'location' => 'Tafetacht']))
            ->assertCreated()->assertJsonPath('data.starts_at', '2027-01-12T09:00:00+00:00')->assertJsonCount(2, 'data.participants')->json('data.id');
        $this->assertSame(['Invitation: Site visit'], $this->told($guest));
        $this->assertSame([], $this->told($me));

        $this->putJson(self::URL."/$id", $this->payload(['starts_at' => '2027-01-13T10:00:00+01:00', 'ends_at' => '2027-01-13T11:00:00+01:00']))->assertOk()->assertJsonCount(2, 'data.participants');
        $this->deleteJson(self::URL."/$id")->assertNoContent();
        $this->assertEqualsCanonicalizing(['Invitation: Site visit', 'Event changed: Site visit', 'Event cancelled: Site visit'], $this->told($guest));
    }

    public function test_dates_are_checked(): void
    {
        $this->signIn('sales');
        $this->postJson(self::URL, $this->payload(['ends_at' => '2027-01-12T09:00:00+01:00']))->assertUnprocessable()->assertJsonValidationErrors('ends_at');
        $this->postJson(self::URL, $this->payload(['all_day' => true]))->assertUnprocessable();
        $this->postJson(self::URL, $this->payload(['all_day' => true, 'starts_at' => '2027-01-12', 'ends_at' => '2027-01-14']))
            ->assertCreated()->assertJsonPath('data.starts_at', '2027-01-12')->assertJsonPath('data.ends_at', '2027-01-14');
        $this->getJson('/api/v1/admin/calendar?from=2027-01-01&to=2028-01-01')->assertUnprocessable();
    }

    public function test_private_events_stay_between_the_people_invited(): void
    {
        $owner = $this->staff('sales');
        $guest = $this->staff('editor');
        $this->actingAs($owner);
        $private = $this->postJson(self::URL, $this->payload(['title' => 'Private talk', 'is_private' => true, 'participant_ids' => [$guest->id]]))->assertCreated()->json('data.id');
        $shared = $this->postJson(self::URL, $this->payload())->assertCreated()->json('data.id');

        $this->actingAs($guest);
        $this->getJson(self::JANUARY)->assertOk()->assertJsonCount(2, 'data.events');
        $this->getJson(self::JANUARY.'&mine=1')->assertOk()->assertJsonCount(1, 'data.events');
        $this->putJson(self::URL."/$shared", $this->payload())->assertForbidden();

        $this->signIn('admin');
        $this->getJson(self::JANUARY)->assertOk()->assertJsonCount(1, 'data.events');
        $this->getJson(self::URL."/$private")->assertNotFound();
        $this->deleteJson(self::URL."/$private")->assertNotFound();
        $this->getJson('/api/v1/admin/search?q=Private')->assertOk()->assertJsonPath('data.events', []);
        $this->putJson(self::URL."/$shared", $this->payload(['title' => 'Moved']))->assertOk();
    }

    public function test_events_that_started_before_the_period_are_included(): void
    {
        $this->signIn('sales');
        $this->postJson(self::URL, $this->payload(['all_day' => true, 'starts_at' => '2026-12-20', 'ends_at' => '2027-01-03']))->assertCreated();
        $this->getJson(self::JANUARY)->assertJsonCount(1, 'data.events');
        $this->getJson('/api/v1/admin/calendar?from=2027-01-10&to=2027-01-31')->assertJsonCount(0, 'data.events');
    }

    public function test_the_calendar_shows_only_what_the_role_may_see(): void
    {
        $this->signIn('admin');
        $client = $this->client();
        $invoice = $this->postJson('/api/v1/admin/invoices', $this->documentPayload($client, ['due_date' => '2027-01-20']))->assertCreated()->json('data.id');
        $this->postJson("/api/v1/admin/invoices/$invoice/issue")->assertOk();
        $this->postJson('/api/v1/leads', $this->leadPayload())->assertCreated();
        Lead::query()->update(['preferred_meeting_at' => '2027-01-15 10:00:00']);
        $supplier = $this->postJson('/api/v1/admin/suppliers', ['name' => 'Bois du Sud'])->assertCreated()->json('data.id');
        $this->postJson('/api/v1/admin/supplier-invoices', ['supplier_id' => $supplier, 'supplier_number' => 'F-9', 'currency' => 'MAD', 'issue_date' => '2027-01-02', 'due_date' => '2027-01-25', 'subtotal' => 100, 'tax_total' => 20])->assertCreated();
        Task::create(['title' => 'Somebody else', 'due_date' => '2027-01-20', 'created_by' => $this->staff('sales')->id]);

        $kinds = $this->getJson(self::JANUARY)->assertOk()->assertJsonCount(1, 'data.tasks')->json('data.dates.*.kind');
        $this->assertEqualsCanonicalizing(['lead_meeting', 'invoice_due', 'supplier_due'], $kinds);
        $this->signIn('marketing');
        $this->assertSame(['lead_meeting'], $this->getJson(self::JANUARY)->assertJsonCount(0, 'data.tasks')->json('data.dates.*.kind'));
        $this->signIn('editor');
        $this->assertSame([], $this->getJson(self::JANUARY)->json('data.dates'));
    }

    public function test_reminders_arrive_once_and_again_after_a_change(): void
    {
        $me = $this->signIn('sales', ['locale' => 'en']);
        $id = $this->postJson(self::URL, $this->payload(['reminder_minutes' => 60]))->assertCreated()->json('data.id');
        $check = fn () => $this->getJson('/api/v1/admin/notifications')->assertOk()->json('meta.unread');
        $this->assertSame(0, $check());
        $this->travelTo('2027-01-12 08:01:00');
        $this->assertSame(1, $check());
        $this->assertSame(1, $check());
        $this->assertSame(['Reminder: Site visit'], $this->told($me));

        $this->putJson(self::URL."/$id", $this->payload(['reminder_minutes' => 60, 'starts_at' => '2027-01-14T10:00:00+01:00', 'ends_at' => '2027-01-14T11:00:00+01:00']))->assertOk();
        $this->assertSame(1, $check());
        $this->travelTo('2027-01-14 08:30:00');
        $this->assertSame(2, $check());
    }

    public function test_no_reminder_for_events_that_are_over(): void
    {
        $this->signIn('sales');
        $this->postJson(self::URL, $this->payload(['reminder_minutes' => 60]))->assertCreated();
        $this->travelTo('2027-01-13 08:00:00');
        $this->getJson('/api/v1/admin/notifications')->assertOk()->assertJsonPath('meta.unread', 0);
        $this->assertNull(CalendarEvent::first()->participants()->first()->pivot->reminded_at);
    }
}
