<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\User;
use App\Models\Activity;
use App\Models\Notification;
use Illuminate\Http\Request;

class ProjectController extends Controller
{
    private function accessibleIds($user)
    {
        $role = $user->role;
        return Project::where(function ($q) use ($user, $role) {
            if ($role === 'developer') {
                // Developer: only projects they created or are a member of
                $q->where('created_by', $user->id)
                  ->orWhereHas('members', fn ($q) => $q->where('user_id', $user->id));
            } else {
                // Admin/Manager: all projects in their teams
                $q->where('created_by', $user->id)
                  ->orWhereHas('members', fn ($q) => $q->where('user_id', $user->id))
                  ->orWhereHas('team.members', fn ($q) => $q->where('user_id', $user->id));
            }
        })->pluck('id');
    }

    public function index(Request $request)
    {
        $ids = $this->accessibleIds($request->user());
        $projects = Project::whereIn('id', $ids)
            ->with(['team:id,name', 'creator:id,name', 'members:id,name,email,avatar'])
            ->withCount('tasks')
            ->when($request->status, fn ($q) => $q->where('status', $request->status))
            ->latest()->get();
        return response()->json(['projects' => $projects]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:255', 'description' => 'nullable|string',
            'team_id' => 'required|exists:teams,id',
            'status' => 'nullable|in:active,completed,on_hold,cancelled',
            'color' => 'nullable|string|max:20',
            'start_date' => 'nullable|date', 'deadline' => 'nullable|date',
        ]);
        $project = Project::create(array_merge($data, [
            'created_by' => $request->user()->id,
            'status'     => $data['status'] ?? 'active',
            'color'      => $data['color'] ?? '#6366f1',
        ]));
        $project->members()->attach($request->user()->id, ['role' => 'manager']);
        Activity::create([
            'user_id' => $request->user()->id, 'type' => 'project_created',
            'subject_type' => Project::class, 'subject_id' => $project->id,
            'description' => $request->user()->name.' created project "'.$project->name.'"',
        ]);
        return response()->json(['message' => 'Project created.', 'project' => $project->load(['team:id,name','creator:id,name','members:id,name,email,avatar'])], 201);
    }

    public function show(Request $request, Project $project)
    {
        return response()->json(['project' => $project->load([
            'team:id,name','creator:id,name','members:id,name,email,avatar',
            'tasks.assignee:id,name,email,avatar','tasks.creator:id,name',
            'tasks.comments.user:id,name,avatar','tasks.files',
        ])]);
    }

    public function update(Request $request, Project $project)
    {
        $data = $request->validate([
            'name' => 'sometimes|string|max:255', 'description' => 'nullable|string',
            'status' => 'nullable|in:active,completed,on_hold,cancelled',
            'color' => 'nullable|string|max:20', 'start_date' => 'nullable|date',
            'deadline' => 'nullable|date', 'progress' => 'nullable|integer|min:0|max:100',
        ]);
        $project->update($data);
        Activity::create([
            'user_id' => $request->user()->id, 'type' => 'project_updated',
            'subject_type' => Project::class, 'subject_id' => $project->id,
            'description' => $request->user()->name.' updated project "'.$project->name.'"',
        ]);
        foreach ($project->members as $member) {
            if ($member->id !== $request->user()->id) {
                Notification::create([
                    'user_id' => $member->id, 'type' => 'project_updated',
                    'title' => 'Project Updated', 'message' => 'Project "'.$project->name.'" was updated.',
                    'link' => '/projects/'.$project->id,
                ]);
            }
        }
        return response()->json(['message' => 'Project updated.', 'project' => $project->fresh()->load(['team:id,name','creator:id,name','members:id,name,email,avatar'])]);
    }

    public function destroy(Project $project)
    {
        $project->delete();
        return response()->json(['message' => 'Project deleted.']);
    }

    // Add member by EMAIL or NAME (search)
    public function addMember(Request $request, Project $project)
    {
        $data = $request->validate(['search' => 'required|string|min:2', 'role' => 'nullable|in:manager,developer,viewer']);
        $user = User::where('email', $data['search'])->orWhere('name', 'like', '%'.$data['search'].'%')->first();
        if (!$user) return response()->json(['message' => 'No user found with that email or name.'], 404);
        if ($project->members()->where('user_id', $user->id)->exists())
            return response()->json(['message' => $user->name.' is already a project member.'], 422);
        $project->members()->attach($user->id, ['role' => $data['role'] ?? 'developer']);
        Notification::create(['user_id' => $user->id, 'type' => 'added_to_project',
            'title' => 'Added to Project', 'message' => 'You were added to project "'.$project->name.'"', 'link' => '/projects/'.$project->id]);
        Activity::create(['user_id' => $request->user()->id, 'type' => 'member_added',
            'subject_type' => Project::class, 'subject_id' => $project->id,
            'description' => $request->user()->name.' added '.$user->name.' to "'.$project->name.'"']);
        return response()->json(['message' => $user->name.' added.', 'user' => $user, 'project' => $project->fresh()->load('members:id,name,email,avatar')]);
    }

    // Search users by email/name (live search)
    public function searchUsers(Request $request, Project $project)
    {
        $q = $request->get('q', '');
        $users = User::where(function ($query) use ($q) {
            $query->where('email', 'like', '%'.$q.'%')->orWhere('name', 'like', '%'.$q.'%');
        })->whereNotIn('id', $project->members()->pluck('users.id'))
          ->limit(8)->get(['id','name','email','avatar','role','job_title']);
        return response()->json(['users' => $users]);
    }
}
