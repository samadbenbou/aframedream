<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        /* Money spent without a supplier invoice to pay later: receipts, fees, salaries, refunds to staff. */
        Schema::create('expenses', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 30)->unique();             // DEP-2026-00001
            $table->date('spent_on')->index();
            $table->string('category', 30)->index();
            $table->string('label');
            $table->string('merchant')->nullable();
            $table->string('currency', 3)->default('MAD');
            $table->decimal('total', 14, 2);                       // TTC
            $table->decimal('tax_total', 14, 2)->default(0);       // recoverable VAT only
            $table->string('method', 20)->default('card');
            $table->foreignId('team_member_id')->nullable()->constrained()->restrictOnDelete(); // who advanced the money, null when the company paid
            $table->foreignId('client_project_id')->nullable()->constrained()->nullOnDelete();
            $table->string('status', 20)->default('approved')->index(); // pending, approved, refused, reimbursed
            $table->text('decision_note')->nullable();
            $table->foreignId('decided_by')->nullable()->constrained('users')->nullOnDelete();
            $table->date('reimbursed_on')->nullable()->index();
            $table->string('reimbursed_method', 20)->nullable();
            $table->string('receipt_path')->nullable();            // private disk
            $table->string('receipt_name')->nullable();
            $table->text('notes')->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('expenses');
    }
};
