<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pos_shifts', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('shift_number', 80)->unique();
            $table->foreignUuid('user_id')->constrained('users')->restrictOnDelete();
            $table->foreignUuid('school_year_id')->constrained('school_years')->restrictOnDelete();
            $table->timestamp('opened_at')->index();
            $table->timestamp('closed_at')->nullable();
            $table->decimal('opening_cash', 12, 2)->default(0);
            $table->decimal('expected_cash', 12, 2)->default(0);
            $table->decimal('declared_cash', 12, 2)->nullable();
            $table->decimal('variance', 12, 2)->nullable();
            $table->string('status', 30)->default('open')->index();
            $table->foreignUuid('verified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('verified_at')->nullable();
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['user_id', 'status'], 'idx_shifts_user_status');
            $table->index(['school_year_id', 'opened_at'], 'idx_shifts_sy_opened');
            $table->index('deleted_at', 'idx_shifts_deleted_at');
        });

        Schema::create('pos_sales', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('receipt_number', 80)->unique();
            $table->foreignUuid('pos_shift_id')->constrained('pos_shifts')->restrictOnDelete();
            $table->foreignUuid('cashier_id')->constrained('users')->restrictOnDelete();
            $table->foreignUuid('school_year_id')->constrained('school_years')->restrictOnDelete();
            $table->string('customer_name', 150)->nullable();
            $table->decimal('subtotal', 12, 2);
            $table->decimal('total_amount', 12, 2);
            $table->decimal('amount_tendered', 12, 2);
            $table->decimal('change_amount', 12, 2);
            $table->string('status', 30)->default('completed')->index();
            $table->timestamp('voided_at')->nullable();
            $table->foreignUuid('voided_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['school_year_id', 'status', 'created_at'], 'idx_sales_sy_status_created');
            $table->index(['pos_shift_id', 'status'], 'idx_sales_shift_status');
            $table->index('created_at', 'idx_sales_created_at');
            $table->index('deleted_at', 'idx_sales_deleted_at');
        });

        Schema::create('pos_sale_items', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('pos_sale_id')->constrained('pos_sales')->cascadeOnDelete();
            $table->foreignUuid('product_id')->constrained('products')->restrictOnDelete();
            $table->unsignedInteger('quantity');
            $table->decimal('unit_price', 12, 2);
            $table->decimal('line_total', 12, 2);
            $table->timestamps();
            $table->softDeletes();

            $table->index(['pos_sale_id', 'product_id'], 'idx_sale_items_sale_prod');
            $table->index('deleted_at', 'idx_sale_items_deleted_at');
        });

        Schema::create('pos_void_requests', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('pos_sale_id')->constrained('pos_sales')->restrictOnDelete();
            $table->foreignUuid('requested_by')->constrained('users')->restrictOnDelete();
            $table->foreignUuid('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->text('reason');
            $table->string('status', 30)->default('pending')->index();
            $table->timestamp('approved_at')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['status', 'created_at'], 'idx_voids_status_created');
            $table->index('deleted_at', 'idx_voids_deleted_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pos_void_requests');
        Schema::dropIfExists('pos_sale_items');
        Schema::dropIfExists('pos_sales');
        Schema::dropIfExists('pos_shifts');
    }
};
