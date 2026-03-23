<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class TaskTimer extends Model
{
    protected $fillable = [
        'task_id','user_id','started_at','stopped_at',
        'duration_seconds','note','stop_reason',
    ];

    protected $casts = [
        'started_at'  => 'datetime',
        'stopped_at'  => 'datetime',
    ];

    protected $appends = ['duration_human','is_running'];

    public function task() { return $this->belongsTo(Task::class); }
    public function user() { return $this->belongsTo(User::class); }

    public function getIsRunningAttribute(): bool
    {
        return is_null($this->stopped_at);
    }

    public function getDurationHumanAttribute(): string
    {
        $secs = $this->is_running
            ? max(0, now()->diffInSeconds($this->started_at, false))
            : (int) $this->duration_seconds;
        return $this->formatSeconds(abs($secs));
    }

    /**
     * Stop the timer safely — always use absolute difference, never negative.
     */
    public function stop(string $reason = 'manual'): void
    {
        $now      = now();
        $duration = max(0, (int) abs($now->diffInSeconds($this->started_at)));

        $this->update([
            'stopped_at'       => $now,
            'duration_seconds' => $duration,
            'stop_reason'      => $reason,
        ]);
    }

    private function formatSeconds(int $secs): string
    {
        $h = floor($secs / 3600);
        $m = floor(($secs % 3600) / 60);
        $s = $secs % 60;
        return sprintf('%02d:%02d:%02d', $h, $m, $s);
    }
}
