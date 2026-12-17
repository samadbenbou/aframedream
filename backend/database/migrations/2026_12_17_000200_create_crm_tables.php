<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('clients', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 30)->unique();            // CL-2026-00001
            $table->string('type', 20)->default('individual');     // individual | company
            $table->string('name');                                // contact person / full name
            $table->string('company_name')->nullable();
            $table->string('email')->nullable()->index();
            $table->string('phone', 40)->nullable();
            $table->string('country', 2)->nullable();              // ISO 3166-1 alpha-2
            $table->string('city')->nullable();
            $table->text('address')->nullable();
            $table->string('ice', 30)->nullable();                 // Identifiant Commun de l'Entreprise (Morocco)
            $table->string('tax_id', 40)->nullable();              // IF / VAT number
            $table->string('locale', 2)->default('fr');
            $table->text('notes')->nullable();
            $table->unsignedBigInteger('source_lead_id')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('leads', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 30)->unique();            // LD-2026-00001
            $table->string('type', 20)->default('client')->index(); // client | investor
            $table->string('source', 40)->index();                  // contact_form, quote_request, meeting_request, investment_guide, investment_contact, chat, phone, whatsapp, email, referral, manual
            $table->string('status', 20)->default('new')->index();  // new, contacted, qualified, proposal, negotiation, won, lost
            $table->string('full_name');
            $table->string('email')->index();
            $table->string('phone', 40)->nullable();
            $table->string('country', 2)->nullable()->index();
            $table->string('city')->nullable();
            $table->string('locale', 2)->default('fr')->index();
            $table->foreignId('service_id')->nullable()->constrained()->nullOnDelete();
            $table->string('project_location')->nullable();
            $table->string('budget_range', 40)->nullable()->index(); // option key from settings (investment.budget_options / contact.budget_options)
            $table->string('investment_interest', 60)->nullable();
            $table->text('message')->nullable();
            $table->dateTime('preferred_meeting_at')->nullable();
            $table->foreignId('assigned_to')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('client_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamp('consent_at')->nullable();
            $table->string('privacy_version', 20)->nullable();
            $table->string('ip_hash', 64)->nullable();
            $table->string('user_agent', 255)->nullable();
            $table->string('page_url', 500)->nullable();
            $table->json('utm')->nullable();
            $table->json('meta')->nullable();
            $table->timestamp('last_contacted_at')->nullable();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['created_at']);
        });

        Schema::create('lead_activities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('lead_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->string('type', 30);   // note, call, email, meeting, whatsapp, status_change, assignment, system
            $table->text('body')->nullable();
            $table->json('data')->nullable();
            $table->timestamp('occurred_at')->nullable();
            $table->timestamps();
        });

        Schema::create('client_projects', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 30)->unique();            // PRJ-2026-0001
            $table->foreignId('client_id')->constrained()->cascadeOnDelete();
            $table->foreignId('service_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('manager_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('name');
            $table->string('location')->nullable();
            $table->string('status', 20)->default('planning')->index(); // planning, in_progress, on_hold, completed, cancelled
            $table->date('start_date')->nullable();
            $table->date('end_date')->nullable();
            $table->decimal('budget', 14, 2)->nullable();
            $table->string('currency', 3)->default('MAD');
            $table->unsignedTinyInteger('progress')->default(0);
            $table->text('description')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('client_projects');
        Schema::dropIfExists('lead_activities');
        Schema::dropIfExists('leads');
        Schema::dropIfExists('clients');
    }
};
