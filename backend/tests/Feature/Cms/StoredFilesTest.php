<?php

namespace Tests\Feature\Cms;

use App\Http\Controllers\Web\StoredFileController;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Tests\Concerns\InteractsWithBackOffice;
use Tests\TestCase;

/** Hosting without a permanent disk: uploads live in the database and are served by Laravel. */
class StoredFilesTest extends TestCase
{
    use InteractsWithBackOffice, RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        config(['filesystems.disks.public.driver' => 'database', 'filesystems.disks.local.driver' => 'database']);
        Storage::forgetDisk(['public', 'local']);
        Route::get('/api/stored/{path}', StoredFileController::class)->where('path', '.+');
    }

    public function test_files_larger_than_one_part_come_back_unchanged(): void
    {
        $bytes = random_bytes(2 * 1024 * 1024 + 17);
        Storage::disk('local')->put('a/b/big.bin', $bytes);

        $this->assertTrue($bytes === Storage::disk('local')->get('a/b/big.bin'));
        $this->assertSame(strlen($bytes), Storage::disk('local')->size('a/b/big.bin'));
        $this->assertTrue($bytes === stream_get_contents(Storage::disk('local')->readStream('a/b/big.bin')));
        $this->assertFalse(Storage::disk('public')->exists('a/b/big.bin'));
        $this->assertDatabaseCount('stored_file_chunks', 3);

        Storage::disk('local')->put('a/b/big.bin', '');
        $this->assertSame('', Storage::disk('local')->get('a/b/big.bin'));
    }

    public function test_directories_move_copy_and_delete(): void
    {
        $disk = Storage::disk('local');
        $disk->put('x/one.txt', '1');
        $disk->put('x/y/two.txt', '2');
        $disk->put('xz/three.txt', '3');

        $this->assertSame(['x/one.txt'], $disk->files('x'));
        $this->assertSame(['x/y'], $disk->directories('x'));
        $this->assertEqualsCanonicalizing(['x/one.txt', 'x/y/two.txt'], $disk->allFiles('x'));
        $disk->copy('x/one.txt', 'x/copy.txt');
        $disk->move('x/one.txt', 'moved.txt');
        $this->assertSame('1', $disk->get('moved.txt'));
        $this->assertSame('1', $disk->get('x/copy.txt'));
        $disk->deleteDirectory('x');
        $this->assertEqualsCanonicalizing(['moved.txt', 'xz/three.txt'], $disk->allFiles());
        $this->assertDatabaseCount('stored_file_chunks', 2);
        $this->assertNull($disk->get('missing.txt'));
    }

    public function test_an_uploaded_image_is_served_and_deleted(): void
    {
        $this->signIn();
        $media = $this->postJson('/api/v1/admin/media', ['file' => UploadedFile::fake()->image('cabin.png', 40, 30)])->assertCreated()->json('data');
        $path = str($media['url'])->after('/storage/');

        $response = $this->get("/api/stored/$path")->assertOk()->assertHeader('Content-Type', 'image/png');
        $this->assertSame([40, 30], array_slice(getimagesizefromstring($response->getContent()), 0, 2));
        $this->get("/api/stored/$path", ['If-None-Match' => $response->headers->get('ETag')])->assertStatus(304);

        $this->deleteJson("/api/v1/admin/media/{$media['id']}")->assertNoContent();
        $this->get("/api/stored/$path")->assertNotFound();
        $this->assertDatabaseCount('stored_file_chunks', 0);
    }

    public function test_private_files_are_not_served(): void
    {
        Storage::disk('local')->put('supplier-invoices/secret.pdf', 'secret');
        $this->get('/api/stored/supplier-invoices/secret.pdf')->assertNotFound();
    }
}
