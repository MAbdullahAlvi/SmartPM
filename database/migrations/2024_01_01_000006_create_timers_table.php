<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // Work hour configuration per user
        Schema::create('work_hour_configs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->time('work_start')->default('09:00:00');
            $table->time('work_end')->default('17:00:00');
            $table->json('work_days')->default('[1,2,3,4,5]'); // 1=Mon..7=Sun
            $table->integer('daily_hours_target')->default(8);
            $table->string('timezone')->default('UTC');
            $table->boolean('auto_stop_tasks')->default(true);
            $table->boolean('auto_start_timer')->default(true);
            $table->timestamps();
            $table->unique('user_id');
        });

        // Individual task timer sessions
        Schema::create('task_timers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('task_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->timestamp('started_at');
            $table->timestamp('stopped_at')->nullable();
            $table->unsignedInteger('duration_seconds')->default(0)->unsigned(); // always positive
            $table->string('note')->nullable();
            $table->enum('stop_reason', ['manual','work_hours_ended','task_completed','auto'])->default('manual');
            $table->timestamps();
            $table->index(['user_id','started_at']);
            $table->index(['task_id','user_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('task_timers');
        Schema::dropIfExists('work_hour_configs');
    }
};
