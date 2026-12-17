<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('departments', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('name', 150)->unique();
            $table->string('code', 30)->unique();
            $table->string('contact_person', 120)->nullable();
            $table->decimal('monthly_quota', 12, 2)->nullable();
            $table->string('access_pin_hash');
            $table->timestamp('pin_expires_at')->nullable();
            $table->unsignedSmallInteger('failed_pin_attempts')->default(0);
            $table->timestamp('pin_locked_until')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
            $table->softDeletes();

            $table->index('deleted_at', 'idx_departments_deleted_at');
        });

        Schema::create('requisitions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('reference_number', 80)->unique();
            $table->foreignUuid('department_id')->constrained('departments')->restrictOnDelete();
            $table->foreignUuid('school_year_id')->constrained('school_years')->restrictOnDelete();
            $table->string('requester_name', 150);
            $table->text('purpose')->nullable();
            $table->string('status', 30)->default('pending')->index();
            $table->foreignUuid('encoded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignUuid('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('reviewed_at')->nullable();
            $table->text('review_remarks')->nullable();
            $table->foreignUuid('released_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('released_at')->nullable();
            $table->string('received_by_name', 150)->nullable();
            $table->string('signature_path')->nullable();
            $table->string('pickup_verified_via', 30)->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['school_year_id', 'status', 'created_at'], 'idx_req_sy_status_created');
            $table->index(['department_id', 'status'], 'idx_req_dept_status');
            $table->index('deleted_at', 'idx_req_deleted_at');
        });

        Schema::create('requisition_items', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('requisition_id')->constrained('requisitions')->cascadeOnDelete();
            $table->foreignUuid('product_id')->constrained('products')->restrictOnDelete();
            $table->unsignedInteger('requested_qty');
            $table->unsignedInteger('approved_qty')->nullable();
            $table->unsignedInteger('released_qty')->default(0);
            $table->timestamps();
            $table->softDeletes();

            $table->index(['requisition_id', 'product_id'], 'idx_req_items_req_prod');
            $table->index('deleted_at', 'idx_req_items_deleted_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('requisition_items');
        Schema::dropIfExists('requisitions');
        Schema::dropIfExists('departments');
    }
};
