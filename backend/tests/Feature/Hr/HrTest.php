<?php

namespace Tests\Feature\Hr;

use App\Models\TeamMember;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class HrTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    private const ADMIN = '/api/v1/admin';

    public function test_someone_asks_for_leave_and_hr_answers(): void
    {
        $hr = $this->staff('hr', ['locale' => 'en']);
        $person = $this->staff('editor', ['locale' => 'en']);
        $member = TeamMember::create(['full_name' => 'Youssef Amrani', 'user_id' => $person->id]);
        $year = now()->year + 1;
        $monday = now()->setDate($year, 6, 1)->next('Monday')->toDateString();
        $nextMonday = now()->setDate($year, 6, 1)->next('Monday')->addWeek()->toDateString();

        $this->actingAs($person);
        $url = self::ADMIN.'/my-space/leave';
        $id = $this->postJson($url, ['type' => 'annual', 'starts_on' => $monday, 'ends_on' => $nextMonday])->assertCreated()
            ->assertJsonPath('data.days', 7)->assertJsonPath('data.status', 'pending')->json('data.id'); // the Sunday is not counted
        $this->postJson($url, ['type' => 'sick', 'starts_on' => $nextMonday, 'ends_on' => $nextMonday])->assertUnprocessable()->assertJsonValidationErrors('starts_on');
        $this->postJson(self::ADMIN."/leave-requests/$id/decide", ['status' => 'approved'])->assertForbidden();
        $this->assertSame('Youssef Amrani asks for leave', $hr->notifications()->first()->data['title']);

        $this->actingAs($hr);
        $this->postJson(self::ADMIN."/leave-requests/$id/decide", ['status' => 'approved', 'days' => 6])->assertOk()->assertJsonPath('data.days', 6);
        $this->postJson(self::ADMIN."/leave-requests/$id/decide", ['status' => 'refused'])->assertConflict();
        $this->getJson(self::ADMIN."/leave-requests?year=$year")->assertOk()->assertJsonPath('balances.0.taken', 6)->assertJsonPath('balances.0.left', 12)->assertJsonPath('data.0.member.id', $member->id);
        $this->getJson(self::ADMIN."/calendar?from=$monday&to=$nextMonday")->assertOk()->assertJsonPath('data.dates.0.until', $nextMonday);

        $this->actingAs($person);
        $this->assertSame('Your leave is approved', $person->notifications()->first()->data['title']);
        $this->postJson("$url/$id/cancel")->assertConflict();
        $this->signIn('sales');
        $this->getJson(self::ADMIN.'/my-space')->assertOk()->assertJsonPath('data', null);
        $this->postJson($url, ['type' => 'annual', 'starts_on' => $monday, 'ends_on' => $monday])->assertNotFound();
        $this->getJson(self::ADMIN."/calendar?from=$monday&to=$nextMonday")->assertOk()->assertJsonCount(0, 'data.dates');
    }

    public function test_documents_are_private_until_shared_with_the_person(): void
    {
        Storage::fake('local');
        $person = $this->staff('editor');
        $member = TeamMember::create(['full_name' => 'Youssef', 'user_id' => $person->id]);
        $this->signIn('hr');
        $url = self::ADMIN."/team-members/{$member->id}/documents";
        $id = $this->postJson($url, ['file' => UploadedFile::fake()->create('cin.pdf', 20, 'application/pdf'), 'type' => 'identity'])->assertCreated()->json('data.id');
        $this->postJson($url, ['file' => UploadedFile::fake()->create('x.exe', 5), 'type' => 'other'])->assertUnprocessable();
        $this->get(self::ADMIN."/team-documents/$id")->assertOk();

        $this->actingAs($person);
        $this->getJson(self::ADMIN.'/my-space')->assertJsonCount(0, 'data.documents');
        $this->get(self::ADMIN."/my-space/documents/$id")->assertNotFound();
        $this->getJson(self::ADMIN."/team-documents/$id")->assertForbidden();
        $this->signIn('hr');
        $this->putJson(self::ADMIN."/team-documents/$id", ['is_shared' => true])->assertOk();
        $this->actingAs($person);
        $this->get(self::ADMIN."/my-space/documents/$id")->assertOk();
        $other = $this->signIn('editor');
        TeamMember::create(['full_name' => 'Other', 'user_id' => $other->id]);
        $this->get(self::ADMIN."/my-space/documents/$id")->assertNotFound();
    }

    public function test_a_card_shows_only_what_was_chosen(): void
    {
        Storage::fake('local');
        $this->signIn('manager');
        $m = TeamMember::create(['full_name' => 'Salma Idrissi', 'job_title' => 'Architect; designer', 'phone' => '+212 600 000 000', 'email' => 'salma@example.com']);
        $url = self::ADMIN."/team-members/{$m->id}";
        $this->postJson("$url/photo", ['photo' => UploadedFile::fake()->image('me.jpg', 900, 600)])->assertOk();
        [$w, $h] = getimagesizefromstring(Storage::disk('local')->get($m->fresh()->photo_path));
        $this->assertSame([512, 512], [$w, $h]);
        $path = $this->putJson("$url/card", ['enabled' => true, 'card_phone' => true])->assertOk()->json('data.card_path');
        $card = '/api/v1/cards/'.basename($path);
        $this->getJson($card)->assertOk()->assertExactJson(['data' => ['full_name' => 'Salma Idrissi', 'job_title' => 'Architect; designer', 'phone' => '+212 600 000 000', 'email' => null, 'has_photo' => true]]);
        $this->get("$card/photo")->assertOk()->assertHeader('Content-Type', 'image/jpeg');
        $vcf = $this->get("$card/contact.vcf")->assertOk()->getContent();
        $this->assertStringContainsString('TITLE:Architect\; designer', $vcf);
        $this->assertStringNotContainsString('salma@example.com', $vcf);
        $m->fresh()->update(['status' => 'left']);
        $this->getJson($card)->assertNotFound();
    }
}
