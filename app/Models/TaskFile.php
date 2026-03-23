<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class TaskFile extends Model
{
    use HasFactory;
    protected $fillable = ['task_id','user_id','filename','original_name','mime_type','size','path'];
    protected $appends  = ['url'];

    public function getUrlAttribute(): string
    {
        return asset('storage/'.$this->path);
    }
    public function task() { return $this->belongsTo(Task::class); }
    public function user() { return $this->belongsTo(User::class); }
}
