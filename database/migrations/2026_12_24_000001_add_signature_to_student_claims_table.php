<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('student_claims', function (Blueprint $table) {
            $table->string('received_by_name', 150)->nullable()->after('claimed_at');
            $table->string('signature_path', 255)->nullable()->after('received_by_name');
        });
    }

    public function down(): void
    {
        Schema::table('student_claims', function (Blueprint $table) {
            $table->dropColumn(['received_by_name', 'signature_path']);
        });
    }
};
