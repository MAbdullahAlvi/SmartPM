<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Activity;
use App\Models\Project;
use Illuminate\Http\Request;

class ActivityController extends Controller
{
    public function index(Request $request)
    {
        $user       = $request->user();
        $projectIds = Project::where(function ($q) use ($user) {
            $q->where('created_by', $user->id)
              ->orWhereHas('members', fn ($q) => $q->where('user_id', $user->id));
        })->pluck('id');

        $activities = Activity::with('user:id,name,avatar')
            ->where(function ($q) use ($user, $projectIds) {
                $q->where('user_id', $user->id)
                  ->orWhere(function ($q2) use ($projectIds) {
                      $q2->where('subject_type', Project::class)
                         ->whereIn('subject_id', $projectIds);
                  });
            })
            ->latest()
            ->paginate(30);

        return response()->json(['activities' => $activities]);
    }

    public function forProject(Request $request, int $projectId)
    {
        $activities = Activity::with('user:id,name,avatar')
            ->where('subject_type', Project::class)
            ->where('subject_id', $projectId)
            ->latest()
            ->take(50)
            ->get();

        return response()->json(['activities' => $activities]);
    }
}
