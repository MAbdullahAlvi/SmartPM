<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = ['name','email','password','role','avatar','job_title','bio'];

    protected $hidden = ['password','remember_token'];

    protected $casts = [
        'email_verified_at' => 'datetime',
        'password'          => 'hashed',
    ];

    protected $appends = ['avatar_url'];

    public function getAvatarUrlAttribute(): string
    {
        if ($this->avatar) {
            return asset('storage/'.$this->avatar);
        }
        return 'https://ui-avatars.com/api/?name='.urlencode($this->name).'&background=6366f1&color=fff&bold=true';
    }

    public function teams()
    {
        return $this->belongsToMany(Team::class, 'team_members')
                    ->withPivot('role','joined_at')->withTimestamps();
    }

    public function ownedTeams()   { return $this->hasMany(Team::class, 'owner_id'); }
    public function projects()     { return $this->belongsToMany(Project::class, 'project_members')->withPivot('role')->withTimestamps(); }
    public function createdProjects() { return $this->hasMany(Project::class, 'created_by'); }
    public function assignedTasks()   { return $this->hasMany(Task::class, 'assigned_to'); }
    public function activities()      { return $this->hasMany(Activity::class); }
    public function notifications()   { return $this->hasMany(Notification::class); }
}
