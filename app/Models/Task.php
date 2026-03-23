<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Task extends Model
{
    use HasFactory;

    protected $fillable = [
        'title','description','project_id','created_by','assigned_to',
        'status','priority','position','due_date','completed_at',
        'estimated_hours','actual_hours',
    ];

    protected $casts = [
        'due_date'     => 'date',
        'completed_at' => 'datetime',
    ];

    public function project()    { return $this->belongsTo(Project::class); }
    public function creator()    { return $this->belongsTo(User::class, 'created_by'); }
    public function assignee()   { return $this->belongsTo(User::class, 'assigned_to'); }
    public function comments()   { return $this->hasMany(TaskComment::class); }
    public function files()      { return $this->hasMany(TaskFile::class); }
    public function activities() { return $this->morphMany(Activity::class, 'subject'); }
    public function timers()     { return $this->hasMany(TaskTimer::class); }

    public function activeTimer()
    {
        return $this->timers()->whereNull('stopped_at')->latest()->first();
    }

    public function totalTrackedSeconds(int $userId = null): int
    {
        $q = $this->timers()->whereNotNull('stopped_at');
        if ($userId) $q->where('user_id', $userId);
        return (int) $q->sum('duration_seconds');
    }
}
