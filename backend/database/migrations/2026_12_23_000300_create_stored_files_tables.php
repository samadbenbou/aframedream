<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Uploaded files, for hosting services whose disk is not kept (FILES_STORE=database). Unused otherwise. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('stored_files', function (Blueprint $table) {
            $table->id();
            $table->string('disk', 30);
            $table->string('path', 400);
            $table->string('mime', 120)->nullable();
            $table->unsignedBigInteger('size');
            $table->string('visibility', 10);
            $table->unsignedInteger('modified_at');
            $table->unique(['disk', 'path']);
        });

        Schema::create('stored_file_chunks', function (Blueprint $table) {
            $table->unsignedBigInteger('file_id');
            $table->unsignedInteger('position');
            $table->mediumText('content')->charset('ascii');   // base64, so that no driver or tool can alter the bytes
            $table->primary(['file_id', 'position']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stored_file_chunks');
        Schema::dropIfExists('stored_files');
    }
};
