<?php

namespace Tests\Feature\Crm;

use App\Mail\AppointmentMail;
use App\Mail\HostAppointmentMail;
use App\Models\Appointment;
use App\Models\CalendarEvent;
use App\Models\EmailPreference;
use App\Models\Lead;
use App\Models\LeaveRequest;
use App\Models\Setting;
use App\Models\TeamMember;
use App\Models\User;
use App\Services\BookingService;
use App\Support\Cms\CmsCache;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Mail;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class BookingTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        Carbon::setTestNow('2026-12-28 08:00:00'); // a Monday
    }

    private function open(array $hosts, array $over = []): void
    {
        Setting::put(BookingService::SETTING, $over + [
            'enabled' => true, 'duration' => 60, 'notice_hours' => 2, 'horizon_days' => 2, 'places' => ['phone', 'office', 'video'], 'video_link' => 'https://meet.example/x',
            'hours' => ['1' => [['09:00', '12:00']], '2' => [['09:00', '11:30']], '3' => []], 'closed' => [], 'host_ids' => array_map(fn (User $u) => $u->id, $hosts),
        ], 'booking', false, false);
    }

    private function visitor(array $over = []): array
    {
        return $over + ['starts_at' => '2026-12-29T09:00:00Z', 'place' => 'phone', 'full_name' => 'Yasmine', 'email' => 'y@example.com', 'phone' => '+212 600 112 233', 'locale' => 'en', 'consent' => true, 'privacy_version' => '1'];
    }

    public function test_only_free_times_are_offered(): void
    {
        $this->getJson('/api/v1/booking')->assertOk()->assertJsonPath('data.open', false);
        $a = $this->staff('sales');
        $b = $this->staff('sales');
        $this->open([$a, $b]);
        // Notice of two hours, no half slot at the end of Tuesday, closed on Wednesday.
        $this->getJson('/api/v1/booking')->assertJsonPath('data.days', ['2026-12-28' => ['2026-12-28T10:00:00Z', '2026-12-28T11:00:00Z'], '2026-12-29' => ['2026-12-29T09:00:00Z', '2026-12-29T10:00:00Z']]);

        $event = fn (User $u, array $x) => tap(CalendarEvent::create($x + ['title' => 'Busy', 'is_private' => true]), fn ($e) => $e->participants()->sync([$u->id]));
        $event($a, ['starts_at' => '2026-12-28 10:30:00', 'ends_at' => '2026-12-28 11:15:00']);
        $this->getJson('/api/v1/booking')->assertJsonCount(2, 'data.days.2026-12-28'); // the other one is free
        $event($b, ['starts_at' => '2026-12-28 11:00:00', 'ends_at' => '2026-12-28 12:00:00']);
        $this->getJson('/api/v1/booking')->assertJsonPath('data.days.2026-12-28', ['2026-12-28T10:00:00Z']);

        $event($a, ['starts_at' => '2026-12-29', 'ends_at' => '2026-12-29', 'all_day' => true]);
        $member = TeamMember::create(['full_name' => 'B', 'user_id' => $b->id]);
        LeaveRequest::forceCreate(['team_member_id' => $member->id, 'type' => 'annual', 'starts_on' => '2026-12-29', 'ends_on' => '2026-12-30', 'days' => 2, 'status' => 'approved']);
        $this->getJson('/api/v1/booking')->assertJsonMissingPath('data.days.2026-12-29');
    }

    public function test_a_visitor_books_moves_and_cancels(): void
    {
        $host = $this->staff('sales', ['locale' => 'en', 'name' => 'Salma']);
        $this->open([$host]);
        $this->postJson('/api/v1/booking', $this->visitor(['place' => 'site']))->assertUnprocessable()->assertJsonValidationErrors('place');
        $this->postJson('/api/v1/booking', $this->visitor(['starts_at' => '2026-12-29T09:15:00Z']))->assertUnprocessable()->assertJsonValidationErrors('starts_at');
        $token = $this->postJson('/api/v1/booking', $this->visitor())->assertCreated()->json('data.token');
        $this->postJson('/api/v1/booking', $this->visitor(['email' => 'z@example.com']))->assertUnprocessable()->assertJsonValidationErrors('starts_at');

        $a = Appointment::firstOrFail();
        $this->assertSame('meeting_request', $a->lead->source);
        $this->assertSame([$host->id], $a->event->participants->modelKeys());
        $this->assertContains('New appointment: Appointment: Yasmine', $host->notifications->pluck('data.title'));
        $url = "/api/v1/booking/$token";
        $this->getJson($url)->assertOk()->assertJsonPath('data.with', 'Salma')->assertJsonPath('data.can_change', true)->assertJsonMissingPath('data.email');
        $this->assertStringContainsString('DTSTART:20261229T090000Z', $this->get("$url/calendar.ics")->assertOk()->getContent());

        // Their own time does not block them.
        $this->getJson("/api/v1/booking?moving=$token")->assertJsonCount(2, 'data.days.2026-12-29');
        $this->postJson("$url/move", ['starts_at' => '2026-12-29T10:00:00Z'])->assertOk()->assertJsonPath('data.starts_at', '2026-12-29T10:00:00+00:00');

        // Staff move the event in the calendar: the visitor's page follows.
        $a->fresh()->event->update(['starts_at' => '2026-12-30 15:00:00', 'ends_at' => '2026-12-30 16:00:00']);
        $this->getJson($url)->assertJsonPath('data.starts_at', '2026-12-30T15:00:00+00:00');

        $this->postJson("$url/cancel")->assertOk()->assertJsonPath('data.status', 'cancelled');
        $this->assertSame('client', $a->fresh()->cancelled_by);
        $this->assertSoftDeleted('calendar_events', ['id' => $a->calendar_event_id]);
        $this->postJson("$url/cancel")->assertConflict();
    }

    public function test_each_video_call_has_its_own_room_and_everyone_gets_an_email(): void
    {
        config(['mail.default' => 'array']);
        Mail::fake();
        $host = $this->staff('admin', ['locale' => 'en', 'name' => 'Salma', 'email' => 'host@example.com']);
        $this->open([$host], ['video_link' => null]);
        $video = fn (string $at, array $over = []) => $this->postJson('/api/v1/booking', $this->visitor(['place' => 'video', 'starts_at' => $at] + $over))->assertCreated();
        $first = $video('2026-12-29T09:00:00Z', ['topic' => 'investment'])->assertJsonPath('data.emailed', true)->json('data');
        $a = Appointment::firstOrFail();
        $this->assertStringStartsWith('https://meet.jit.si/AFrameDream-', $first['video_link']);
        $this->assertStringNotContainsString($a->token, $first['video_link']);
        $this->assertSame([$first['video_link'], 'investment', 'investor'], [$a->event->location, $a->topic, $a->lead->type]);
        $this->getJson('/api/v1/booking/'.$first['token'])->assertJsonPath('data.video_link', $first['video_link']);
        $this->assertCount(1, $host->notifications); // the appointment, not also the new lead

        Mail::assertQueued(AppointmentMail::class, fn ($m) => $m->hasTo('y@example.com') && $m->key === 'booked' && str_contains($m->render(), $first['video_link']) && str_contains($m->render(), $first['token']));
        Mail::assertQueued(HostAppointmentMail::class, fn ($m) => $m->hasTo('host@example.com') && $m->hasReplyTo('y@example.com') && str_contains($m->render(), $first['video_link']) && ! str_contains($m->render(), $first['token']));

        $second = $video('2026-12-29T10:00:00Z')->json('data');
        $this->assertNotSame($first['video_link'], $second['video_link']);
        $this->actingAs($host)->getJson('/api/v1/admin/appointments')->assertJsonPath('data.0.video_link', $first['video_link'])->assertJsonPath('data.0.topic', 'investment');

        // The team cancels one: its visitor is told, unless they refused our e-mails.
        $this->deleteJson("/api/v1/admin/calendar-events/{$a->calendar_event_id}")->assertNoContent();
        Mail::assertQueued(AppointmentMail::class, fn ($m) => $m->key === 'cancelled' && $m->hasTo('y@example.com') && ! str_contains($m->render(), $first['video_link']));
        $this->post(EmailPreference::linkFor('y@example.com', 'en'));
        $this->postJson('/api/v1/booking/'.$second['token'].'/cancel')->assertOk();
        Mail::assertQueued(AppointmentMail::class, 3);
    }

    public function test_the_migration_opens_booking_once_for_the_first_administrator(): void
    {
        $migration = require database_path('migrations/2026_12_26_001300_give_appointments_their_own_video_room.php');
        $open = new \ReflectionMethod($migration, 'openBooking');
        $open->invoke($migration);
        CmsCache::bump();
        $this->assertFalse(BookingService::isOpen()); // nobody to receive visitors yet
        $this->staff('sales');
        $admin = $this->staff('admin');
        $open->invoke($migration);
        CmsCache::bump();
        $this->assertSame([true, [$admin->id], ['phone', 'video']], [BookingService::isOpen(), BookingService::config()['host_ids'], BookingService::config()['places']]);
        Setting::put(BookingService::SETTING, ['enabled' => false] + BookingService::config(), 'booking', false, false);
        $open->invoke($migration);
        CmsCache::bump();
        $this->assertFalse(BookingService::isOpen());
    }

    public function test_staff_delete_the_event_and_one_person_cannot_fill_the_calendar(): void
    {
        $this->open([$this->staff('sales'), $this->staff('sales')], ['hours' => ['2' => [['09:00', '17:00']]]]);
        foreach (['09', '10', '11'] as $h) {
            $this->postJson('/api/v1/booking', $this->visitor(['starts_at' => "2026-12-29T$h:00:00Z"]))->assertCreated();
        }
        $this->postJson('/api/v1/booking', $this->visitor(['starts_at' => '2026-12-29T12:00:00Z']))->assertUnprocessable()->assertJsonValidationErrors('email');
        $this->assertSame(1, Lead::count());
        $this->assertCount(2, Appointment::pluck('host_id')->unique()); // shared between the two
        $a = Appointment::first();
        $a->event->delete();
        $this->getJson("/api/v1/booking/{$a->token}")->assertJsonPath('data.status', 'cancelled')->assertJsonPath('data.can_change', false);
    }

    public function test_settings_and_list(): void
    {
        $host = $this->signIn('manager');
        $body = BookingService::config();
        $url = '/api/v1/admin/booking-settings';
        $this->putJson($url, ['enabled' => true] + $body)->assertUnprocessable()->assertJsonValidationErrors('host_ids');
        $this->putJson($url, ['enabled' => true, 'host_ids' => [$host->id], 'hours' => ['1' => [['12:00', '09:00']]]] + $body)->assertUnprocessable();
        $this->getJson('/api/v1/site')->assertJsonPath('data.contact.booking_open', false);
        $this->putJson($url, ['enabled' => true, 'host_ids' => [$host->id]] + $body)->assertOk()->assertJsonPath('data.open', true)->assertJsonPath('data.hours.7', []);
        $this->getJson('/api/v1/site')->assertJsonPath('data.contact.booking_open', true);
        $this->postJson('/api/v1/booking', $this->visitor(['starts_at' => '2026-12-29T09:30:00Z']))->assertCreated();
        $this->getJson('/api/v1/admin/appointments')->assertOk()->assertJsonPath('data.0.full_name', 'Yasmine')->assertJsonPath('data.0.url', fn ($u) => str_contains($u, '/en/booking/'));
        $this->getJson('/api/v1/admin/appointments?when=cancelled')->assertJsonCount(0, 'data');
        $this->actingAs($this->staff('sales'))->getJson($url)->assertForbidden();
        $this->actingAs($this->staff('editor'))->getJson('/api/v1/admin/appointments')->assertForbidden();
    }
}
