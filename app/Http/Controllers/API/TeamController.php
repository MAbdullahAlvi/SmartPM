<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Team;
use App\Models\User;
use App\Models\Activity;
use Illuminate\Http\Request;

class TeamController extends Controller
{
    public function index(Request $request)
    {
        $teams = $request->user()
            ->teams()
            ->with(['owner:id,name,email', 'members:id,name,email,role,avatar'])
            ->withCount(['members', 'projects'])
            ->get();

        return response()->json(['teams' => $teams]);
    }

    public function store(Request $request)
    {
        $data = $request->validate([
            'name'        => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
        ]);

        $team = Team::create([
            'name'        => $data['name'],
            'description' => $data['description'] ?? null,
            'owner_id'    => $request->user()->id,
        ]);

        $team->members()->attach($request->user()->id, [
            'role'      => 'owner',
            'joined_at' => now(),
        ]);

        Activity::create([
            'user_id'      => $request->user()->id,
            'type'         => 'team_created',
            'subject_type' => Team::class,
            'subject_id'   => $team->id,
            'description'  => $request->user()->name.' created team "'.$team->name.'"',
        ]);

        return response()->json([
            'message' => 'Team created.',
            'team'    => $team->load(['owner:id,name,email', 'members:id,name,email,role,avatar']),
        ], 201);
    }

    public function show(Team $team)
    {
        return response()->json([
            'team' => $team->load(['owner:id,name,email', 'members:id,name,email,role,avatar', 'projects']),
        ]);
    }

    public function update(Request $request, Team $team)
    {
        $this->authorizeTeamOwner($request->user(), $team);

        $data = $request->validate([
            'name'        => 'sometimes|string|max:255',
            'description' => 'nullable|string|max:1000',
        ]);

        $team->update($data);

        return response()->json([
            'message' => 'Team updated.',
            'team'    => $team->fresh()->load(['owner:id,name,email', 'members:id,name,email,role,avatar']),
        ]);
    }

    public function destroy(Request $request, Team $team)
    {
        $this->authorizeTeamOwner($request->user(), $team);
        $team->delete();
        return response()->json(['message' => 'Team deleted.']);
    }

    public function addMember(Request $request, Team $team)
    {
        $this->authorizeTeamOwner($request->user(), $team);

        $data = $request->validate([
            'email' => 'required|email',
            'role'  => 'nullable|in:manager,member',
        ]);

        $user = User::where('email', $data['email'])->first();
        if (! $user) {
            return response()->json(['message' => 'No user found with that email address.'], 404);
        }

        if ($team->members()->where('user_id', $user->id)->exists()) {
            return response()->json(['message' => 'User is already a member of this team.'], 422);
        }

        $team->members()->attach($user->id, [
            'role'      => $data['role'] ?? 'member',
            'joined_at' => now(),
        ]);

        Activity::create([
            'user_id'      => $request->user()->id,
            'type'         => 'member_added',
            'subject_type' => Team::class,
            'subject_id'   => $team->id,
            'description'  => $request->user()->name.' added '.$user->name.' to team "'.$team->name.'"',
        ]);

        return response()->json([
            'message' => $user->name.' added to team.',
            'team'    => $team->fresh()->load(['owner:id,name,email', 'members:id,name,email,role,avatar']),
        ]);
    }

    public function removeMember(Request $request, Team $team, User $user)
    {
        $this->authorizeTeamOwner($request->user(), $team);

        if ($team->owner_id === $user->id) {
            return response()->json(['message' => 'Cannot remove the team owner.'], 422);
        }

        $team->members()->detach($user->id);

        return response()->json(['message' => 'Member removed.']);
    }

    private function authorizeTeamOwner(User $authUser, Team $team): void
    {
        $member = $team->members()->where('user_id', $authUser->id)->first();
        $role   = $member?->pivot?->role;

        if ($team->owner_id !== $authUser->id && ! in_array($role, ['owner', 'manager'])) {
            abort(403, 'You do not have permission to manage this team.');
        }
    }
}
