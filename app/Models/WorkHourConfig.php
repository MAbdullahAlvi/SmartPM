<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Carbon\Carbon;

class WorkHourConfig extends Model
{
    protected $fillable = [
        'user_id','work_start','work_end','work_days',
        'daily_hours_target','timezone','auto_stop_tasks','auto_start_timer',
    ];

    protected $casts = [
        'work_days'        => 'array',
        'auto_stop_tasks'  => 'boolean',
        'auto_start_timer' => 'boolean',
    ];

    public function user() { return $this->belongsTo(User::class); }

    /**
     * Check if current time is within configured working hours.
     * Uses the user's configured timezone automatically.
     */
    public function isWorkingHours(): bool
    {
        // Use configured timezone, fallback to UTC
        $tz = $this->timezone ?: 'UTC';

        try {
            $now = Carbon::now($tz);
        } catch (\Exception $e) {
            $now = Carbon::now('UTC');
        }

        // Check work day (1=Monday ... 7=Sunday)
        $dayOfWeek = (int) $now->format('N');
        $workDays  = $this->work_days ?? [1,2,3,4,5];
        if (!in_array($dayOfWeek, $workDays)) {
            return false;
        }

        // Parse start/end in user's timezone
        $dateStr = $now->format('Y-m-d');
        $start   = Carbon::parse($dateStr.' '.$this->work_start, $tz);
        $end     = Carbon::parse($dateStr.' '.$this->work_end,   $tz);

        return $now->between($start, $end);
    }

    /**
     * Get current time in user's configured timezone.
     */
    public function nowInUserTz(): Carbon
    {
        $tz = $this->timezone ?: 'UTC';
        try {
            return Carbon::now($tz);
        } catch (\Exception $e) {
            return Carbon::now('UTC');
        }
    }
}
