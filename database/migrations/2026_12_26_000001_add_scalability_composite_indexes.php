<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('pos_sales', function (Blueprint $table) {
            $table->index(['status', 'created_at'], 'idx_sales_status_created');
            $table->index(['cashier_id', 'status', 'created_at'], 'idx_sales_cashier_status_created');
        });

        Schema::table('requisitions', function (Blueprint $table) {
            $table->index(['status', 'released_at'], 'idx_req_status_released');
        });

        Schema::table('student_claims', function (Blueprint $table) {
            $table->index(['released_by', 'claimed_at'], 'idx_claims_releaser_claimed');
        });

        Schema::table('workspace_notifications', function (Blueprint $table) {
            $table->index(['read_at', 'created_at'], 'idx_notif_read_created');
        });
    }

    public function down(): void
    {
        Schema::table('pos_sales', function (Blueprint $table) {
            $table->dropIndex('idx_sales_status_created');
            $table->dropIndex('idx_sales_cashier_status_created');
        });

        Schema::table('requisitions', function (Blueprint $table) {
            $table->dropIndex('idx_req_status_released');
        });

        Schema::table('student_claims', function (Blueprint $table) {
            $table->dropIndex('idx_claims_releaser_claimed');
        });

        Schema::table('workspace_notifications', function (Blueprint $table) {
            $table->dropIndex('idx_notif_read_created');
        });
    }
};
