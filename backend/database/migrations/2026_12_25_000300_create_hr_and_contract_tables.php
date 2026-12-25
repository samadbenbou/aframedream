<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('team_members', function (Blueprint $table) {
            $table->decimal('leave_days_per_year', 5, 1)->default(18);
            $table->string('photo_path')->nullable();
            $table->string('card_token', 64)->nullable()->unique(); // public business card; empty when switched off
            $table->boolean('card_phone')->default(false);          // what the card shows besides name and job
            $table->boolean('card_email')->default(false);
        });

        Schema::create('leave_requests', function (Blueprint $table) {
            $table->id();
            $table->foreignId('team_member_id')->constrained()->cascadeOnDelete();
            $table->string('type', 20)->default('annual');
            $table->date('starts_on')->index();
            $table->date('ends_on');                                // last day included
            $table->decimal('days', 5, 1);
            $table->text('reason')->nullable();
            $table->string('status', 20)->default('pending')->index(); // pending, approved, refused, cancelled
            $table->text('decision_note')->nullable();
            $table->foreignId('decided_by')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('decided_at')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('team_documents', function (Blueprint $table) {
            $table->id();
            $table->foreignId('team_member_id')->constrained()->cascadeOnDelete();
            $table->string('type', 20)->default('other');
            $table->string('name', 190);
            $table->string('path');
            $table->unsignedInteger('size')->default(0);
            $table->date('expires_on')->nullable();
            $table->boolean('is_shared')->default(false);           // the person can open it in their own space
            $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('contract_templates', function (Blueprint $table) {
            $table->id();
            $table->string('name', 190);
            $table->string('kind', 20)->default('client');
            $table->string('locale', 2)->default('fr');
            $table->mediumText('body');
            $table->timestamps();
        });

        Schema::create('contracts', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 30)->unique();              // CTR-2026-00001
            $table->string('token', 64)->unique();                  // address of the signing page
            $table->string('kind', 20)->default('client')->index(); // client, employment, supplier, other
            $table->string('title', 190);
            $table->string('locale', 2)->default('fr');
            $table->mediumText('body');
            $table->string('status', 20)->default('draft')->index(); // draft, sent, signed, declined, cancelled
            $table->foreignId('client_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('client_project_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('team_member_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('supplier_id')->nullable()->constrained()->nullOnDelete();
            $table->string('signer_name', 120);
            $table->string('signer_email')->nullable();
            $table->string('signer_phone', 40)->nullable();
            $table->date('expires_on')->nullable();                 // last day to sign
            $table->char('content_hash', 64)->nullable();           // of the text as sent
            $table->dateTime('sent_at')->nullable();
            $table->dateTime('viewed_at')->nullable();
            $table->dateTime('signed_at')->nullable();
            $table->string('signed_name', 120)->nullable();         // as typed by the signer
            $table->string('signature_path')->nullable();
            $table->string('signer_ip', 45)->nullable();
            $table->string('signer_agent')->nullable();
            $table->dateTime('declined_at')->nullable();
            $table->text('decline_reason')->nullable();
            $table->foreignId('company_signed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('company_signed_name', 120)->nullable();
            $table->dateTime('company_signed_at')->nullable();
            $table->string('company_signature_path')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        foreach (['contracts', 'contract_templates', 'team_documents', 'leave_requests'] as $t) {
            Schema::dropIfExists($t);
        }
        Schema::table('team_members', function (Blueprint $table) {
            $table->dropUnique(['card_token']);
            $table->dropColumn(['leave_days_per_year', 'photo_path', 'card_token', 'card_phone', 'card_email']);
        });
    }
};
