<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\Task;
use App\Models\Activity;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        $role = $user->role; // admin | manager | developer

        // ── Project IDs the user can see ──────────────────────────────────────
        // Developer: only projects they created OR are a member of
        // Admin/Manager: all projects in their teams + their own
        $projectIds = Project::where(function ($q) use ($user, $role) {
            if ($role === 'developer') {
                $q->where('created_by', $user->id)
                  ->orWhereHas('members', fn ($q) => $q->where('user_id', $user->id));
            } else {
                $q->where('created_by', $user->id)
                  ->orWhereHas('members', fn ($q) => $q->where('user_id', $user->id))
                  ->orWhereHas('team.members', fn ($q) => $q->where('user_id', $user->id));
            }
        })->pluck('id');

        // ── Task query base ───────────────────────────────────────────────────
        $taskBase = Task::whereIn('project_id', $projectIds);

        // Developer only sees their assigned tasks
        if ($role === 'developer') {
            $taskBase = $taskBase->where('assigned_to', $user->id);
        }

        $totalProjects     = $projectIds->count();
        $activeProjects    = Project::whereIn('id', $projectIds)->where('status', 'active')->count();
        $completedProjects = Project::whereIn('id', $projectIds)->where('status', 'completed')->count();
        $totalTasks        = (clone $taskBase)->count();
        $completedTasks    = (clone $taskBase)->where('status', 'completed')->count();
        $myTasks           = Task::where('assigned_to', $user->id)->whereIn('project_id', $projectIds)->whereNotIn('status', ['completed'])->count();
        $overdueTasks      = (clone $taskBase)->whereNotIn('status', ['completed'])->whereNotNull('due_date')->where('due_date', '<', today())->count();

        // Tasks by status
        $tasksByStatus = (clone $taskBase)->select('status', DB::raw('count(*) as count'))->groupBy('status')->pluck('count', 'status');

        // Tasks by priority
        $tasksByPriority = (clone $taskBase)->select('priority', DB::raw('count(*) as count'))->groupBy('priority')->pluck('count', 'priority');

        // Weekly completions
        $weeklyCompletion = (clone $taskBase)
            ->where('status', 'completed')
            ->where('completed_at', '>=', now()->subDays(6)->startOfDay())
            ->select(DB::raw('DATE(completed_at) as date'), DB::raw('count(*) as count'))
            ->groupBy('date')->orderBy('date')->get();

        // Recent activities
        $actQuery = Activity::with('user:id,name,avatar')
            ->where(function ($q) use ($user, $projectIds, $role) {
                if ($role === 'developer') {
                    $q->where('user_id', $user->id);
                } else {
                    $q->where('user_id', $user->id)
                      ->orWhere(function ($q2) use ($projectIds) {
                          $q2->where('subject_type', Project::class)->whereIn('subject_id', $projectIds);
                      });
                }
            })->latest()->take(10)->get();

        // Recent projects
        $recentProjects = Project::whereIn('id', $projectIds)
            ->with('team:id,name')->withCount('tasks')->latest()->take(5)->get();

        // Upcoming my tasks
        $upcomingTasks = Task::where('assigned_to', $user->id)
            ->whereIn('project_id', $projectIds)
            ->whereNotIn('status', ['completed'])
            ->with('project:id,name,color')
            ->orderBy('due_date')->take(5)->get();

        // Team productivity (admin/manager only)
        $teamProductivity = [];
        if ($role !== 'developer') {
            $teamProductivity = User::whereHas('teams', function ($q) use ($user) {
                $q->whereHas('members', fn ($q2) => $q2->where('user_id', $user->id));
            })
            ->withCount([
                'assignedTasks as total_tasks'    => fn ($q) => $q->whereIn('project_id', $projectIds),
                'assignedTasks as completed_tasks' => fn ($q) => $q->whereIn('project_id', $projectIds)->where('status', 'completed'),
            ])
            ->take(6)->get(['id','name','email','avatar']);
        }

        return response()->json([
            'stats' => [
                'total_projects'     => $totalProjects,
                'active_projects'    => $activeProjects,
                'completed_projects' => $completedProjects,
                'total_tasks'        => $totalTasks,
                'completed_tasks'    => $completedTasks,
                'my_tasks'           => $myTasks,
                'overdue_tasks'      => $overdueTasks,
                'completion_rate'    => $totalTasks > 0 ? round(($completedTasks / $totalTasks) * 100) : 0,
            ],
            'tasks_by_status'   => $tasksByStatus,
            'tasks_by_priority' => $tasksByPriority,
            'weekly_completion' => $weeklyCompletion,
            'recent_activities' => $actQuery,
            'recent_projects'   => $recentProjects,
            'upcoming_tasks'    => $upcomingTasks,
            'team_productivity' => $teamProductivity,
            'user_role'         => $role,
        ]);
    }
}
