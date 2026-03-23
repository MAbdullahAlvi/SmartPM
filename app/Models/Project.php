<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Project extends Model
{
    use HasFactory;

    protected $fillable = ['name','description','team_id','created_by','status','color','start_date','deadline','progress'];

    protected $casts = ['start_date' => 'date', 'deadline' => 'date'];

    protected $appends = ['completion_percentage'];

    public function getCompletionPercentageAttribute(): int
    {
        $total = $this->tasks()->count();
        if ($total === 0) return 0;
        return (int) round(($this->tasks()->where('status','completed')->count() / $total) * 100);
    }

    public function team()       { return $this->belongsTo(Team::class); }
    public function creator()    { return $this->belongsTo(User::class, 'created_by'); }
    public function members()    { return $this->belongsToMany(User::class, 'project_members')->withPivot('role')->withTimestamps(); }
    public function tasks()      { return $this->hasMany(Task::class); }
    public function activities() { return $this->morphMany(Activity::class, 'subject'); }
}
