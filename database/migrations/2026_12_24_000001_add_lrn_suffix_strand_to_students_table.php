<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('students', function (Blueprint $table) {
            $table->string('lrn', 20)->nullable()->index()->after('student_number');
            $table->string('suffix', 20)->nullable()->after('last_name');
            $table->string('strand', 60)->nullable()->index()->after('grade_level');

            $table->unique(['school_year_id', 'lrn'], 'uniq_students_sy_lrn');
        });
    }

    public function down(): void
    {
        Schema::table('students', function (Blueprint $table) {
            $table->dropUnique('uniq_students_sy_lrn');
            $table->dropIndex(['lrn']);
            $table->dropIndex(['strand']);
            $table->dropColumn(['lrn', 'suffix', 'strand']);
        });
    }
};
