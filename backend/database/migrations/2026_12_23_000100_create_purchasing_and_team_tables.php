<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('suppliers', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 30)->unique();            // FRN-2026-00001
            $table->string('name');                                // company or trade name
            $table->string('contact_name')->nullable();
            $table->string('category', 30)->default('other')->index();
            $table->string('email')->nullable();
            $table->string('phone', 40)->nullable();
            $table->string('country', 2)->nullable();
            $table->string('city')->nullable();
            $table->text('address')->nullable();
            $table->string('ice', 30)->nullable();
            $table->string('tax_id', 40)->nullable();
            $table->string('bank_name')->nullable();
            $table->string('bank_rib', 40)->nullable();
            $table->unsignedSmallInteger('payment_terms_days')->default(30);
            $table->text('notes')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();
        });

        /* Invoices received from suppliers. "Overdue" is derived from due_date, never stored. */
        Schema::create('supplier_invoices', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 30)->unique();            // ACH-2026-00001 (internal)
            $table->foreignId('supplier_id')->constrained()->restrictOnDelete();
            $table->foreignId('client_project_id')->nullable()->constrained()->nullOnDelete();
            $table->string('supplier_number', 60);                 // number printed on the supplier's invoice
            $table->string('subject')->nullable();
            $table->string('currency', 3)->default('MAD');
            $table->string('status', 20)->default('unpaid')->index(); // unpaid, partially_paid, paid, cancelled
            $table->date('issue_date');
            $table->date('due_date')->nullable()->index();
            $table->decimal('subtotal', 14, 2)->default(0);        // HT
            $table->decimal('tax_total', 14, 2)->default(0);
            $table->decimal('total', 14, 2)->default(0);           // TTC
            $table->decimal('amount_paid', 14, 2)->default(0);
            $table->text('notes')->nullable();
            $table->string('attachment_path')->nullable();         // private disk
            $table->string('attachment_name')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();
            $table->index(['supplier_id', 'supplier_number']);
        });

        Schema::create('supplier_payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('supplier_invoice_id')->constrained()->cascadeOnDelete();
            $table->decimal('amount', 14, 2);
            $table->string('method', 20)->default('bank_transfer');
            $table->date('paid_at');
            $table->string('reference')->nullable();
            $table->text('notes')->nullable();
            $table->foreignId('recorded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        /* Company staff. Most people never sign in: user_id links the few who also have a dashboard account. */
        Schema::create('team_members', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 30)->unique();            // EMP-2026-00001
            $table->foreignId('user_id')->nullable()->unique()->constrained()->nullOnDelete();
            $table->string('full_name');
            $table->string('job_title')->nullable();
            $table->string('department', 30)->default('construction')->index();
            $table->string('contract_type', 20)->default('permanent');
            $table->string('status', 20)->default('active')->index(); // active, on_leave, left
            $table->string('email')->nullable();
            $table->string('phone', 40)->nullable();
            $table->string('city')->nullable();
            $table->text('address')->nullable();
            $table->string('national_id', 30)->nullable();         // CIN / passport
            $table->string('cnss_number', 30)->nullable();
            $table->date('hire_date')->nullable();
            $table->date('end_date')->nullable();
            $table->decimal('pay_amount', 12, 2)->nullable();
            $table->string('pay_period', 10)->default('month');    // month, day, hour
            $table->string('emergency_contact')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('client_project_team_member', function (Blueprint $table) {
            $table->foreignId('client_project_id')->constrained()->cascadeOnDelete();
            $table->foreignId('team_member_id')->constrained()->cascadeOnDelete();
            $table->primary(['client_project_id', 'team_member_id']);
        });
    }

    public function down(): void
    {
        foreach (['client_project_team_member', 'team_members', 'supplier_payments', 'supplier_invoices', 'suppliers'] as $t) {
            Schema::dropIfExists($t);
        }
    }
};
