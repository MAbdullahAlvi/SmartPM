<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Task;
use App\Models\TaskTimer;
use App\Models\Project;
use App\Models\Activity;
use App\Models\Notification;
use Illuminate\Http\Request;

class TaskController extends Controller
{
    public function index(Request $request, Project $project)
    {
        $user  = $request->user();
        $query = $project->tasks()
            ->with(['assignee:id,name,email,avatar', 'creator:id,name', 'comments.user:id,name,avatar', 'files'])
            ->orderBy('position');

        // Developer only sees their assigned tasks
        if ($user->role === 'developer') {
            $query->where('assigned_to', $user->id);
        }

        $tasks = $query->get()->map(function ($task) {
            // Attach total tracked seconds for display
            $task->total_tracked_seconds = $task->totalTrackedSeconds();
            $task->total_tracked_human   = $this->h($task->total_tracked_seconds);
            $task->active_timer          = $task->activeTimer();
            return $task;
        });

        return response()->json(['tasks' => $tasks]);
    }

    public function store(Request $request, Project $project)
    {
        $data = $request->validate([
            'title'           => 'required|string|max:255',
            'description'     => 'nullable|string',
            'assigned_to'     => 'nullable|exists:users,id',
            'status'          => 'nullable|in:todo,in_progress,review,completed',
            'priority'        => 'nullable|in:low,medium,high,urgent',
            'due_date'        => 'nullable|date',
            'estimated_hours' => 'nullable|integer|min:0',
        ]);

        $status   = $data['status'] ?? 'todo';
        $position = $project->tasks()->where('status', $status)->max('position') + 1;

        $task = $project->tasks()->create(array_merge($data, [
            'created_by' => $request->user()->id,
            'status'     => $status,
            'priority'   => $data['priority'] ?? 'medium',
            'position'   => $position,
        ]));

        Activity::create([
            'user_id' => $request->user()->id, 'type' => 'task_created',
            'subject_type' => Task::class, 'subject_id' => $task->id,
            'description' => $request->user()->name.' created task "'.$task->title.'" in '.$project->name,
        ]);

        if (!empty($data['assigned_to']) && $data['assigned_to'] != $request->user()->id) {
            Notification::create([
                'user_id' => $data['assigned_to'], 'type' => 'task_assigned',
                'title' => 'New Task Assigned',
                'message' => 'You were assigned "'.$task->title.'" in '.$project->name,
                'link' => '/projects/'.$project->id,
                'data' => ['task_id' => $task->id, 'project_id' => $project->id],
            ]);
        }

        return response()->json(['message' => 'Task created.', 'task' => $task->load(['assignee:id,name,email,avatar', 'creator:id,name'])], 201);
    }

    public function show(Project $project, Task $task)
    {
        $task->total_tracked_seconds = $task->totalTrackedSeconds();
        $task->total_tracked_human   = $this->h($task->total_tracked_seconds);
        return response()->json(['task' => $task->load(['assignee:id,name,email,avatar', 'creator:id,name', 'comments.user:id,name,avatar', 'files'])]);
    }

    public function update(Request $request, Project $project, Task $task)
    {
        $data = $request->validate([
            'title'           => 'sometimes|string|max:255',
            'description'     => 'nullable|string',
            'assigned_to'     => 'nullable|exists:users,id',
            'status'          => 'nullable|in:todo,in_progress,review,completed',
            'priority'        => 'nullable|in:low,medium,high,urgent',
            'position'        => 'nullable|integer|min:0',
            'due_date'        => 'nullable|date',
            'estimated_hours' => 'nullable|integer|min:0',
            'actual_hours'    => 'nullable|integer|min:0',
        ]);

        $oldStatus   = $task->status;
        $oldAssignee = $task->assigned_to;

        if (isset($data['status']) && $data['status'] === 'completed' && $oldStatus !== 'completed') {
            $data['completed_at'] = now();
            // Stop any running timer for this task
            TaskTimer::where('task_id', $task->id)->whereNull('stopped_at')
                ->get()->each(fn ($t) => $t->stop('task_completed'));
        } elseif (isset($data['status']) && $data['status'] !== 'completed') {
            $data['completed_at'] = null;
        }

        $task->update($data);

        if (isset($data['status']) && $data['status'] !== $oldStatus) {
            Activity::create([
                'user_id' => $request->user()->id, 'type' => 'task_status_changed',
                'subject_type' => Task::class, 'subject_id' => $task->id,
                'description' => $request->user()->name.' moved "'.$task->title.'" to '.str_replace('_',' ', $task->status),
                'metadata' => ['old' => $oldStatus, 'new' => $task->status],
            ]);
        }

        if (isset($data['assigned_to']) && $data['assigned_to'] != $oldAssignee && $data['assigned_to']) {
            Notification::create([
                'user_id' => $data['assigned_to'], 'type' => 'task_assigned',
                'title' => 'Task Assigned', 'message' => 'You were assigned "'.$task->title.'" in '.$project->name,
                'link' => '/projects/'.$project->id,
            ]);
        }

        $task->total_tracked_seconds = $task->totalTrackedSeconds();
        $task->total_tracked_human   = $this->h($task->total_tracked_seconds);

        return response()->json(['message' => 'Task updated.', 'task' => $task->fresh()->load(['assignee:id,name,email,avatar', 'creator:id,name'])]);
    }

    public function destroy(Project $project, Task $task)
    {
        $task->delete();
        return response()->json(['message' => 'Task deleted.']);
    }

    public function reorder(Request $request, Project $project)
    {
        $data = $request->validate([
            'tasks'            => 'required|array',
            'tasks.*.id'       => 'required|integer|exists:tasks,id',
            'tasks.*.status'   => 'required|in:todo,in_progress,review,completed',
            'tasks.*.position' => 'required|integer|min:0',
        ]);
        foreach ($data['tasks'] as $item) {
            Task::where('id', $item['id'])->update(['status' => $item['status'], 'position' => $item['position']]);
        }
        return response()->json(['message' => 'Tasks reordered.']);
    }

    public function addComment(Request $request, Project $project, Task $task)
    {
        $data    = $request->validate(['content' => 'required|string|max:5000']);
        $comment = $task->comments()->create(['user_id' => $request->user()->id, 'content' => $data['content']]);
        Activity::create([
            'user_id' => $request->user()->id, 'type' => 'comment_added',
            'subject_type' => Task::class, 'subject_id' => $task->id,
            'description' => $request->user()->name.' commented on "'.$task->title.'"',
        ]);
        return response()->json(['message' => 'Comment added.', 'comment' => $comment->load('user:id,name,avatar')], 201);
    }

    public function uploadFile(Request $request, Project $project, Task $task)
    {
        $request->validate(['file' => 'required|file|max:10240']);
        $file     = $request->file('file');
        $path     = $file->store('task-files/'.$task->id, 'public');
        $taskFile = $task->files()->create([
            'user_id' => $request->user()->id, 'filename' => basename($path),
            'original_name' => $file->getClientOriginalName(), 'mime_type' => $file->getMimeType(),
            'size' => $file->getSize(), 'path' => $path,
        ]);
        return response()->json(['message' => 'File uploaded.', 'file' => $taskFile], 201);
    }

    private function h(int $s): string
    {
        return sprintf('%02d:%02d:%02d', floor($s/3600), floor(($s%3600)/60), $s%60);
    }
}
