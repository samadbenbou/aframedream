<?php

namespace Tests\Feature\Hr;

use App\Models\TeamMember;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

class ProfilePhotoTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    private function upload(string $name = 'me.jpg')
    {
        return $this->postJson('/api/v1/auth/me/photo', ['photo' => UploadedFile::fake()->image($name, 600, 800)]);
    }

    private function files(): int
    {
        return count(Storage::disk('local')->allFiles('team-photos'));
    }

    public function test_one_photo_for_the_account_and_the_staff_record(): void
    {
        Storage::fake('local');
        $user = $this->signIn('editor');
        $url = $this->upload()->assertOk()->json('data.avatar_url');
        $this->get($url)->assertOk()->assertHeader('Content-Type', 'image/jpeg');
        $this->assertSame(1, $this->files());

        // The record made later takes the photo over, and the address stays that of the person.
        $member = TeamMember::create(['full_name' => 'Youssef', 'job_title' => 'Writer', 'user_id' => $user->id]);
        $this->assertNotNull($member->fresh()->photo_path);
        $this->assertNull($user->fresh()->avatar_path);
        $this->assertSame($url, $user->fresh()->avatar_url);

        // Changed from either side, it changes on both, and nothing is left behind.
        $new = $this->actingAs($user->fresh())->upload()->assertOk()->json('data.avatar_url');
        $this->assertNotSame($url, $new);
        $this->assertSame(1, $this->files());
        $this->signIn('manager');
        $this->postJson("/api/v1/admin/team-members/{$member->id}/photo", ['photo' => UploadedFile::fake()->image('hr.png', 300, 300)])->assertOk();
        $this->assertNotSame($new, $user->fresh()->avatar_url);
        $this->get($user->fresh()->avatar_url)->assertOk();
        $this->assertSame($user->fresh()->avatar_url, collect($this->getJson('/api/v1/admin/meta')->json('data.users'))->firstWhere('id', $user->id)['avatar_url']);

        $this->actingAs($user->fresh())->deleteJson('/api/v1/auth/me/photo')->assertOk()->assertJsonPath('data.avatar_url', null);
        $this->assertSame(0, $this->files());
        $this->get("/api/v1/admin/users/{$user->id}/photo")->assertNotFound();
    }

    public function test_photos_are_only_for_staff_and_must_be_pictures(): void
    {
        Storage::fake('local');
        $this->upload()->assertUnauthorized();
        $user = $this->signIn('hr');
        $this->postJson('/api/v1/auth/me/photo', ['photo' => UploadedFile::fake()->createWithContent('x.jpg', '<?php')])->assertStatus(422);
        $this->assertNull($user->fresh()->avatar_url);
        $this->getJson('/api/v1/admin/staff-threads')->assertOk();
    }

    public function test_private_conversations_show_the_photo_of_the_other_person(): void
    {
        Storage::fake('local');
        $other = $this->signIn('sales');
        $this->upload()->assertOk();
        $this->signIn('manager');
        $this->postJson('/api/v1/admin/staff-threads', ['user_ids' => [$other->id]])->assertSuccessful()->assertJsonPath('data.photo_url', $other->fresh()->avatar_url);
    }
}
