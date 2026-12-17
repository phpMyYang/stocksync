<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('categories', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('name', 120)->unique();
            $table->string('slug', 140)->unique();
            $table->text('description')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
            $table->softDeletes();

            $table->index('deleted_at', 'idx_categories_deleted_at');
        });

        Schema::create('suppliers', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('name', 150)->index();
            $table->string('contact_person', 120)->nullable();
            $table->string('email', 150)->nullable();
            $table->string('phone', 40)->nullable();
            $table->text('address')->nullable();
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
            $table->softDeletes();

            $table->index('deleted_at', 'idx_suppliers_deleted_at');
        });

        Schema::create('products', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('category_id')->constrained('categories')->restrictOnDelete();
            $table->string('sku', 80)->unique();
            $table->string('barcode', 100)->nullable()->unique();
            $table->string('name', 180)->index();
            $table->text('description')->nullable();
            $table->string('image_path')->nullable();
            $table->string('product_type', 30)->index();
            $table->string('unit_of_measure', 30)->default('pcs');
            $table->decimal('cost_price', 12, 2)->default(0);
            $table->decimal('selling_price', 12, 2)->default(0);
            $table->integer('stock_quantity')->default(0)->index();
            $table->integer('min_stock_level')->default(10);
            $table->boolean('is_active')->default(true)->index();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['product_type', 'is_active'], 'idx_products_type_active');
            $table->index(['category_id', 'is_active'], 'idx_products_cat_active');
            $table->index(['stock_quantity', 'min_stock_level'], 'idx_products_low_stock');
            $table->index('deleted_at', 'idx_products_deleted_at');
        });

        Schema::create('stock_movements', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('product_id')->constrained('products')->restrictOnDelete();
            $table->foreignUuid('school_year_id')->nullable()->constrained('school_years')->nullOnDelete();
            $table->foreignUuid('supplier_id')->nullable()->constrained('suppliers')->nullOnDelete();
            $table->foreignUuid('performed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('movement_type', 30)->index();
            $table->integer('quantity_change');
            $table->integer('balance_before');
            $table->integer('balance_after');
            $table->decimal('unit_cost', 12, 2)->nullable();
            $table->string('reference_number', 100)->nullable()->index();
            $table->string('reference_type', 100)->nullable();
            $table->uuid('reference_id')->nullable();
            $table->text('remarks')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['product_id', 'created_at'], 'idx_movements_prod_created');
            $table->index(['school_year_id', 'movement_type'], 'idx_movements_sy_type');
            $table->index(['reference_type', 'reference_id'], 'idx_movements_reference');
            $table->index('deleted_at', 'idx_movements_deleted_at');
        });

        Schema::create('stock_adjustments', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('reference_number', 100)->unique();
            $table->foreignUuid('product_id')->constrained('products')->restrictOnDelete();
            $table->foreignUuid('school_year_id')->nullable()->constrained('school_years')->nullOnDelete();
            $table->foreignUuid('requested_by')->constrained('users')->restrictOnDelete();
            $table->foreignUuid('reviewed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('adjustment_type', 30)->index();
            $table->integer('quantity_delta');
            $table->text('reason');
            $table->string('status', 30)->default('pending')->index();
            $table->text('review_remarks')->nullable();
            $table->timestamp('reviewed_at')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['status', 'created_at'], 'idx_adjustments_status_created');
            $table->index(['school_year_id', 'status'], 'idx_adjustments_sy_status');
            $table->index('deleted_at', 'idx_adjustments_deleted_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_adjustments');
        Schema::dropIfExists('stock_movements');
        Schema::dropIfExists('products');
        Schema::dropIfExists('suppliers');
        Schema::dropIfExists('categories');
    }
};
