<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/** Links that let staff choose their password. Kept apart from password_reset_tokens because they live longer. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('staff_invitation_tokens', function (Blueprint $table) {
            $table->string('email')->primary();
            $table->string('token');
            $table->timestamp('created_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('staff_invitation_tokens');
    }
};
