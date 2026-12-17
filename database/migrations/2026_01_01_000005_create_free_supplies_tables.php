<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('students', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('school_year_id')->constrained('school_years')->restrictOnDelete();
            $table->string('student_number', 50)->index();
            $table->string('first_name', 100);
            $table->string('last_name', 100);
            $table->string('middle_name', 100)->nullable();
            $table->string('grade_level', 50)->index();
            $table->string('section', 80)->index();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
            $table->softDeletes();

            $table->unique(['school_year_id', 'student_number'], 'uniq_students_sy_number');
            $table->index(['school_year_id', 'grade_level', 'section'], 'idx_students_sy_grade_sec');
            $table->index('deleted_at', 'idx_students_deleted_at');
        });

        Schema::create('free_supply_campaigns', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('school_year_id')->constrained('school_years')->restrictOnDelete();
            $table->string('name', 150);
            $table->text('description')->nullable();
            $table->string('target_grade_level', 50)->nullable()->index();
            $table->string('target_section', 80)->nullable();
            $table->date('starts_at')->nullable();
            $table->date('ends_at')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->foreignUuid('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['school_year_id', 'is_active'], 'idx_campaigns_sy_active');
            $table->index('deleted_at', 'idx_campaigns_deleted_at');
        });

        Schema::create('free_supply_campaign_items', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('campaign_id')->constrained('free_supply_campaigns')->cascadeOnDelete();
            $table->foreignUuid('product_id')->constrained('products')->restrictOnDelete();
            $table->unsignedInteger('quantity_per_student')->default(1);
            $table->timestamps();
            $table->softDeletes();

            $table->unique(['campaign_id', 'product_id'], 'uniq_campaign_item_prod');
            $table->index('deleted_at', 'idx_campaign_items_deleted_at');
        });

        Schema::create('student_claims', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('reference_number', 80)->unique();
            $table->foreignUuid('campaign_id')->constrained('free_supply_campaigns')->restrictOnDelete();
            $table->foreignUuid('student_id')->constrained('students')->restrictOnDelete();
            $table->foreignUuid('school_year_id')->constrained('school_years')->restrictOnDelete();
            $table->string('status', 30)->default('partial')->index();
            $table->foreignUuid('released_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('claimed_at')->nullable();
            $table->text('remarks')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->unique(['campaign_id', 'student_id'], 'uniq_claim_campaign_student');
            $table->index(['school_year_id', 'status'], 'idx_claims_sy_status');
            $table->index('deleted_at', 'idx_claims_deleted_at');
        });

        Schema::create('student_claim_items', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('student_claim_id')->constrained('student_claims')->cascadeOnDelete();
            $table->foreignUuid('product_id')->constrained('products')->restrictOnDelete();
            $table->unsignedInteger('required_qty');
            $table->unsignedInteger('claimed_qty')->default(0);
            $table->foreignUuid('released_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('last_released_at')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->unique(['student_claim_id', 'product_id'], 'uniq_claim_item_prod');
            $table->index('deleted_at', 'idx_claim_items_deleted_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('student_claim_items');
        Schema::dropIfExists('student_claims');
        Schema::dropIfExists('free_supply_campaign_items');
        Schema::dropIfExists('free_supply_campaigns');
        Schema::dropIfExists('students');
    }
};
