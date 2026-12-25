<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        /* Booked by a visitor. The calendar event holds the real time; starts_at and ends_at follow it. */
        Schema::create('appointments', function (Blueprint $table) {
            $table->id();
            $table->string('reference', 30)->unique();
            $table->string('token', 48)->unique();               // the visitor's own page, to move or cancel
            $table->string('status', 20)->default('booked')->index();
            $table->string('cancelled_by', 10)->nullable();
            $table->string('place', 20);
            $table->dateTime('starts_at')->index();
            $table->dateTime('ends_at');
            $table->string('full_name');
            $table->string('email')->index();
            $table->string('phone', 40);
            $table->text('message')->nullable();
            $table->string('locale', 5)->default('fr');
            $table->foreignId('host_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('lead_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('calendar_event_id')->nullable()->constrained()->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('coupons', function (Blueprint $table) {
            $table->id();
            $table->string('code', 40)->unique();
            $table->string('label')->nullable();
            $table->string('type', 10);                          // percent | amount (before VAT)
            $table->decimal('value', 14, 2);
            $table->string('currency', 3)->nullable();           // amount only
            $table->date('starts_on')->nullable();
            $table->date('ends_on')->nullable();
            $table->unsignedInteger('max_uses')->nullable();
            $table->boolean('is_active')->default(true);
            $table->foreignId('client_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
        });

        /* The code is copied, so changing or deleting a coupon never changes a document already written. */
        foreach (['quotations', 'invoices'] as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->foreignId('coupon_id')->nullable()->constrained()->nullOnDelete();
                $table->string('coupon_code', 40)->nullable();
                $table->string('coupon_type', 10)->nullable();
                $table->decimal('coupon_value', 14, 2)->nullable();
                $table->decimal('coupon_discount', 14, 2)->default(0); // part of discount_total
            });
        }

        Schema::table('clients', function (Blueprint $table) {
            $table->string('referral_code', 40)->nullable()->unique();
        });

        Schema::create('referrals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('client_id')->constrained()->cascadeOnDelete();       // who recommended us
            $table->foreignId('lead_id')->unique()->constrained()->cascadeOnDelete(); // who came
            $table->string('status', 20)->default('pending')->index();
            $table->decimal('reward', 14, 2)->nullable();
            $table->string('currency', 3)->default('MAD');
            $table->date('paid_on')->nullable();
            $table->string('paid_method', 20)->nullable();
            $table->foreignId('expense_id')->nullable()->constrained()->nullOnDelete();
            $table->string('notes', 1000)->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('referrals');
        Schema::table('clients', fn (Blueprint $table) => $table->dropColumn('referral_code'));
        foreach (['quotations', 'invoices'] as $name) {
            Schema::table($name, function (Blueprint $table) {
                $table->dropConstrainedForeignId('coupon_id');
                $table->dropColumn(['coupon_code', 'coupon_type', 'coupon_value', 'coupon_discount']);
            });
        }
        Schema::dropIfExists('coupons');
        Schema::dropIfExists('appointments');
    }
};
