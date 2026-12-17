<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        /* Investment guide PDFs — stored on the private "local" disk, never publicly addressable. */
        Schema::create('investment_guides', function (Blueprint $table) {
            $table->id();
            $table->string('locale', 2)->index();
            $table->string('title');
            $table->string('version', 30)->default('1.0');
            $table->string('file_path');
            $table->string('original_name');
            $table->unsignedBigInteger('size')->default(0);
            $table->boolean('is_active')->default(true);
            $table->unsignedInteger('download_count')->default(0);
            $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        /* One row per issued temporary download link (token stored hashed). */
        Schema::create('guide_downloads', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lead_id')->constrained()->cascadeOnDelete();
            $table->foreignId('investment_guide_id')->nullable()->constrained()->nullOnDelete();
            $table->string('token_hash', 64)->unique();
            $table->string('locale', 2);
            $table->timestamp('expires_at');
            $table->unsignedInteger('download_count')->default(0);
            $table->timestamp('first_downloaded_at')->nullable();
            $table->timestamp('last_downloaded_at')->nullable();
            $table->boolean('emailed')->default(false);
            $table->timestamps();
        });

        Schema::create('conversations', function (Blueprint $table) {
            $table->id();
            $table->string('public_token', 64)->unique(); // secret shared only with the visitor's browser
            $table->string('visitor_name')->nullable();
            $table->string('visitor_email')->nullable();
            $table->string('visitor_phone', 40)->nullable();
            $table->string('locale', 2)->default('fr');
            $table->string('status', 20)->default('open')->index(); // open | closed
            $table->foreignId('lead_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->unsignedInteger('unread_for_staff')->default(0);
            $table->unsignedInteger('unread_for_visitor')->default(0);
            $table->string('page_url', 500)->nullable();
            $table->string('ip_hash', 64)->nullable();
            $table->timestamp('last_message_at')->nullable()->index();
            $table->timestamps();
        });

        Schema::create('messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('conversation_id')->constrained()->cascadeOnDelete();
            $table->string('sender_type', 10); // visitor | staff | system
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->text('body');
            $table->timestamp('read_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        foreach (['messages', 'conversations', 'guide_downloads', 'investment_guides'] as $t) {
            Schema::dropIfExists($t);
        }
    }
};
