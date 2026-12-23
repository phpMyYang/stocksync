<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::dropIfExists('user_notification_reads');
    }

    public function down(): void
    {
        if (! Schema::hasTable('user_notification_reads')) {
            Schema::create('user_notification_reads', function (Blueprint $table) {
                $table->id();
                $table->foreignUuid('user_id')->constrained('users')->cascadeOnDelete();
                $table->string('notification_key', 160);
                $table->timestamp('read_at');
                $table->timestamps();

                $table->unique(['user_id', 'notification_key']);
            });
        }
    }
};
