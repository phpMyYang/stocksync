<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('personal_access_tokens', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->uuidMorphs('tokenable');
            $table->text('name');
            $table->string('token', 64)->unique();
            $table->text('abilities')->nullable();
            $table->timestamp('last_used_at')->nullable();
            $table->timestamp('expires_at')->nullable()->index();
            $table->timestamps();
        });

        Schema::create('staff_module_permissions', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->unique()->constrained('users')->cascadeOnDelete();
            $table->boolean('can_access_pos')->default(false);
            $table->boolean('can_release_free_supplies')->default(false);
            $table->boolean('can_release_dept_requisitions')->default(false);
            $table->boolean('can_encode_dept_requisitions')->default(false);
            $table->boolean('can_stock_in')->default(false);
            $table->foreignUuid('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index('deleted_at', 'idx_staff_perms_deleted_at');
        });

        Schema::create('school_years', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('name', 50)->unique();
            $table->date('starts_at');
            $table->date('ends_at');
            $table->boolean('is_active')->default(false)->index();
            $table->boolean('is_archived')->default(false)->index();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['is_active', 'is_archived'], 'idx_sy_active_archived');
            $table->index('deleted_at', 'idx_sy_deleted_at');
        });

        Schema::create('system_settings', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->string('key', 100)->unique();
            $table->text('value')->nullable();
            $table->string('group', 50)->default('general')->index();
            $table->string('type', 30)->default('string');
            $table->foreignUuid('updated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index('deleted_at', 'idx_settings_deleted_at');
        });

        Schema::create('activity_logs', function (Blueprint $table) {
            $table->uuid('id')->primary();
            $table->foreignUuid('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('module', 50)->index();
            $table->string('action', 100)->index();
            $table->string('auditable_type')->nullable();
            $table->uuid('auditable_id')->nullable();
            $table->text('description');
            $table->json('properties')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['auditable_type', 'auditable_id'], 'idx_logs_auditable');
            $table->index(['module', 'created_at'], 'idx_logs_module_created');
            $table->index(['user_id', 'created_at'], 'idx_logs_user_created');
            $table->index('created_at', 'idx_logs_created_at');
            $table->index('deleted_at', 'idx_logs_deleted_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('activity_logs');
        Schema::dropIfExists('system_settings');
        Schema::dropIfExists('school_years');
        Schema::dropIfExists('staff_module_permissions');
        Schema::dropIfExists('personal_access_tokens');
    }
};
