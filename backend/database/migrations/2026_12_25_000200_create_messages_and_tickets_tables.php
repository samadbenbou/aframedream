<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        /* Conversations between staff. Times have microseconds: they decide the order and what is unread (TiDB ids do not always grow with time). */
        Schema::create('staff_threads', function (Blueprint $table) {
            $table->id();
            $table->string('name', 120)->nullable();               // groups only
            $table->string('direct_key', 50)->nullable()->unique(); // "3-7": one conversation per pair of people
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('last_message_at', 6)->nullable()->index();
            $table->timestamps();
        });
        Schema::create('staff_thread_user', function (Blueprint $table) {
            $table->foreignId('staff_thread_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->dateTime('last_read_at', 6)->nullable();
            $table->primary(['staff_thread_id', 'user_id']);
        });
        Schema::create('staff_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('staff_thread_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->text('body')->nullable();                      // empty once deleted by its author
            $table->dateTime('created_at', 6);
            $table->dateTime('deleted_at', 6)->nullable();
            $table->index(['staff_thread_id', 'created_at']);
        });

        Schema::create('tickets', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 30)->unique();             // SAV-2026-00001
            $table->string('token', 64)->unique();                 // address of the client's own page
            $table->string('subject');
            $table->string('category', 20)->default('question');
            $table->string('priority', 10)->default('normal');
            $table->string('status', 20)->default('open')->index();
            $table->string('source', 10)->default('staff');        // staff, website
            $table->string('name');
            $table->string('email')->nullable();
            $table->string('phone', 40)->nullable();
            $table->string('locale', 2)->default('fr');
            $table->foreignId('client_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('client_project_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('last_message_at')->nullable()->index();
            $table->dateTime('resolved_at')->nullable();
            $table->dateTime('consent_at')->nullable();
            $table->string('privacy_version', 20)->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
        Schema::create('ticket_messages', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ticket_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->boolean('from_client')->default(false);
            $table->boolean('is_internal')->default(false);        // note between staff, never sent to the client's page
            $table->text('body');
            $table->dateTime('created_at', 6);
            $table->index(['ticket_id', 'created_at']);
        });
    }

    public function down(): void
    {
        foreach (['ticket_messages', 'tickets', 'staff_messages', 'staff_thread_user', 'staff_threads'] as $t) {
            Schema::dropIfExists($t);
        }
    }
};
