<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use App\Models\Task;
use App\Models\TaskTimer;
use App\Models\WorkHourConfig;
use App\Models\Activity;
use Illuminate\Http\Request;
use Carbon\Carbon;

class TimerController extends Controller
{
    /* ─── START ───────────────────────────────────────────────────────────── */
    public function start(Request $request, Task $task)
    {
        $user = $request->user();

        // Only one timer at a time
        $running = TaskTimer::where('user_id', $user->id)
            ->whereNull('stopped_at')
            ->with('task:id,title')
            ->first();

        if ($running) {
            return response()->json([
                'message'        => 'You already have a running timer on "'.$running->task?->title.'". Stop it first before starting a new one.',
                'active_task_id' => $running->task_id,
            ], 422);
        }

        // Get config and check working hours in user's timezone
        $config = WorkHourConfig::firstOrCreate(
            ['user_id' => $user->id],
            [
                'work_start'         => '09:00',
                'work_end'           => '17:00',
                'work_days'          => [1,2,3,4,5],
                'daily_hours_target' => 8,
                'timezone'           => 'Asia/Karachi', // sensible default for PK
                'auto_stop_tasks'    => true,
                'auto_start_timer'   => true,
            ]
        );

        if (!$config->isWorkingHours()) {
            $userNow = $config->nowInUserTz();
            return response()->json([
                'message'  => 'Outside working hours. Your schedule is '
                    .$config->work_start.' – '.$config->work_end
                    .' ('.$config->timezone.'). Current time: '.$userNow->format('H:i').'.'
                    .' Go to Work Hours settings to update your schedule.',
                'in_hours' => false,
            ], 422);
        }

        // Start timer — always store started_at in UTC (Laravel default)
        $timer = TaskTimer::create([
            'task_id'    => $task->id,
            'user_id'    => $user->id,
            'started_at' => now(), // stored as UTC in DB
        ]);

        if ($task->status === 'todo') {
            $task->update(['status' => 'in_progress']);
        }

        Activity::create([
            'user_id'      => $user->id,
            'type'         => 'timer_started',
            'subject_type' => Task::class,
            'subject_id'   => $task->id,
            'description'  => $user->name.' started timer on "'.$task->title.'"',
        ]);

        return response()->json([
            'message' => 'Timer started.',
            'timer'   => $timer->fresh(),
            'task'    => $task->fresh(),
        ], 201);
    }

    /* ─── STOP ────────────────────────────────────────────────────────────── */
    public function stop(Request $request, Task $task)
    {
        $data  = $request->validate(['note' => 'nullable|string|max:500']);
        $user  = $request->user();

        $timer = TaskTimer::where('task_id', $task->id)
            ->where('user_id', $user->id)
            ->whereNull('stopped_at')
            ->latest()
            ->first();

        if (!$timer) {
            return response()->json(['message' => 'No active timer found for this task.'], 404);
        }

        $now      = now();
        // Always use abs to prevent negative values (handles clock drift / timezone edge cases)
        $duration = (int) abs($now->diffInSeconds($timer->started_at));

        $timer->update([
            'stopped_at'       => $now,
            'duration_seconds' => $duration,
            'stop_reason'      => 'manual',
            'note'             => $data['note'] ?? null,
        ]);

        // Total accumulated time across ALL sessions for this task by this user
        $totalSeconds = (int) TaskTimer::where('task_id', $task->id)
            ->where('user_id', $user->id)
            ->whereNotNull('stopped_at')
            ->sum('duration_seconds');

        Activity::create([
            'user_id'      => $user->id,
            'type'         => 'timer_stopped',
            'subject_type' => Task::class,
            'subject_id'   => $task->id,
            'description'  => $user->name.' stopped timer on "'.$task->title
                .'" (session: '.$this->h($duration).', total: '.$this->h($totalSeconds).')',
        ]);

        return response()->json([
            'message'          => 'Timer stopped.',
            'timer'            => $timer->fresh(),
            'session_duration' => $this->h($duration),
            'total_seconds'    => $totalSeconds,
            'total_human'      => $this->h($totalSeconds),
        ]);
    }

    /* ─── ACTIVE timer for current user ──────────────────────────────────── */
    public function active(Request $request)
    {
        $timer = TaskTimer::where('user_id', $request->user()->id)
            ->whereNull('stopped_at')
            ->with(['task:id,title,project_id,status', 'task.project:id,name,color'])
            ->latest()
            ->first();
        return response()->json(['timer' => $timer]);
    }

    /* ─── All timers for a task ───────────────────────────────────────────── */
    public function forTask(Request $request, Task $task)
    {
        $timers = $task->timers()
            ->with('user:id,name,avatar')
            ->orderByDesc('started_at')
            ->get();

        $byUser = $timers->whereNotNull('stopped_at')
            ->groupBy('user_id')
            ->map(fn ($g) => [
                'user'          => $g->first()->user,
                'total_seconds' => (int) $g->sum('duration_seconds'),
                'total_human'   => $this->h((int) $g->sum('duration_seconds')),
                'sessions'      => $g->count(),
            ])->values();

        $totalSeconds = (int) $task->totalTrackedSeconds();

        return response()->json([
            'timers'        => $timers,
            'by_user'       => $byUser,
            'total_seconds' => $totalSeconds,
            'total_human'   => $this->h($totalSeconds),
        ]);
    }

    /* ─── Work config ─────────────────────────────────────────────────────── */
    public function getConfig(Request $request)
    {
        $config = WorkHourConfig::firstOrCreate(
            ['user_id' => $request->user()->id],
            [
                'work_start'         => '09:00',
                'work_end'           => '17:00',
                'work_days'          => [1,2,3,4,5],
                'daily_hours_target' => 8,
                'timezone'           => 'Asia/Karachi',
                'auto_stop_tasks'    => true,
                'auto_start_timer'   => true,
            ]
        );
        return response()->json(['config' => $config]);
    }

    public function saveConfig(Request $request)
    {
        $data = $request->validate([
            'work_start'         => ['required', 'regex:/^\d{2}:\d{2}(:\d{2})?$/'],
            'work_end'           => ['required', 'regex:/^\d{2}:\d{2}(:\d{2})?$/'],
            'work_days'          => 'required|array|min:1',
            'work_days.*'        => 'integer|between:1,7',
            'daily_hours_target' => 'required|numeric|between:1,24',
            'timezone'           => 'required|string|max:100',
            'auto_stop_tasks'    => 'boolean',
            'auto_start_timer'   => 'boolean',
        ]);

        $data['work_start']         = substr($data['work_start'], 0, 5);
        $data['work_end']           = substr($data['work_end'], 0, 5);
        $data['daily_hours_target'] = (int) $data['daily_hours_target'];

        if ($data['work_end'] <= $data['work_start']) {
            return response()->json([
                'message' => 'Validation failed.',
                'errors'  => ['work_end' => ['Work end time must be after start time.']],
            ], 422);
        }

        $config = WorkHourConfig::updateOrCreate(
            ['user_id' => $request->user()->id],
            $data
        );

        return response()->json([
            'message' => 'Work hours saved successfully.',
            'config'  => $config->fresh(),
        ]);
    }

    /* ─── Timesheet ───────────────────────────────────────────────────────── */
    public function timesheet(Request $request)
    {
        $user   = $request->user();
        $period = $request->get('period', 'weekly');
        $date   = $request->get('date', now()->toDateString());

        // Use user's configured timezone for date boundaries
        $config = WorkHourConfig::where('user_id', $user->id)->first();
        $tz     = $config?->timezone ?: 'Asia/Karachi';

        [$start, $end] = $this->range($period, $date, $tz);

        $timers = TaskTimer::where('user_id', $user->id)
            ->whereNotNull('stopped_at')
            ->whereBetween('started_at', [$start, $end])
            ->with(['task:id,title,project_id', 'task.project:id,name,color'])
            ->orderBy('started_at')
            ->get();

        // Group by date in user's timezone
        $byDay = $timers->groupBy(fn ($t) => Carbon::parse($t->started_at)->timezone($tz)->format('Y-m-d'))
            ->map(fn ($g, $day) => [
                'date'          => $day,
                'total_seconds' => (int) $g->sum('duration_seconds'),
                'total_human'   => $this->h((int) $g->sum('duration_seconds')),
                'entries'       => $g->map(fn ($t) => [
                    'id'               => $t->id,
                    'task_id'          => $t->task_id,
                    'task_title'       => $t->task?->title,
                    'project_name'     => $t->task?->project?->name,
                    'project_color'    => $t->task?->project?->color,
                    'started_at'       => Carbon::parse($t->started_at)->timezone($tz)->toDateTimeString(),
                    'stopped_at'       => Carbon::parse($t->stopped_at)->timezone($tz)->toDateTimeString(),
                    'duration_seconds' => (int) $t->duration_seconds,
                    'duration_human'   => $t->duration_human,
                    'note'             => $t->note,
                ])->values(),
            ])->values();

        $byProject = $timers->groupBy(fn ($t) => $t->task?->project_id)
            ->map(fn ($g) => [
                'project_name'  => $g->first()?->task?->project?->name ?? 'Unknown',
                'project_color' => $g->first()?->task?->project?->color ?? '#6366f1',
                'total_seconds' => (int) $g->sum('duration_seconds'),
                'total_human'   => $this->h((int) $g->sum('duration_seconds')),
            ])->values();

        $total = (int) $timers->sum('duration_seconds');

        return response()->json([
            'period'        => $period,
            'start'         => $start,
            'end'           => $end,
            'timezone'      => $tz,
            'total_seconds' => $total,
            'total_human'   => $this->h($total),
            'by_day'        => $byDay,
            'by_project'    => $byProject,
            'config'        => $config,
        ]);
    }

    /* ─── End-of-day auto stop ────────────────────────────────────────────── */
    public function endOfDayStop(Request $request)
    {
        $user    = $request->user();
        $config  = WorkHourConfig::where('user_id', $user->id)->first();
        $stopped = 0;

        TaskTimer::where('user_id', $user->id)
            ->whereNull('stopped_at')
            ->with('task')
            ->get()
            ->each(function ($timer) use ($config, $user, &$stopped) {
                $timer->stop('work_hours_ended');
                $stopped++;
                if ($config?->auto_stop_tasks && $timer->task?->status === 'in_progress') {
                    $timer->task->update(['status' => 'todo']);
                    Activity::create([
                        'user_id'      => $user->id,
                        'type'         => 'task_auto_reset',
                        'subject_type' => Task::class,
                        'subject_id'   => $timer->task->id,
                        'description'  => '"'.$timer->task->title.'" moved back to Todo (work day ended)',
                    ]);
                }
            });

        return response()->json([
            'message'        => "Stopped {$stopped} timer(s).",
            'timers_stopped' => $stopped,
        ]);
    }

    /* ─── Helpers ─────────────────────────────────────────────────────────── */
    private function h(int $s): string
    {
        $s = abs($s); // safety
        return sprintf('%02d:%02d:%02d', floor($s/3600), floor(($s%3600)/60), $s%60);
    }

    private function range(string $period, string $date, string $tz = 'UTC'): array
    {
        try {
            $d = Carbon::parse($date, $tz);
        } catch (\Exception $e) {
            $d = Carbon::parse($date, 'UTC');
        }

        return match($period) {
            'daily'   => [$d->copy()->startOfDay()->utc(),   $d->copy()->endOfDay()->utc()],
            'weekly'  => [$d->copy()->startOfWeek()->utc(),  $d->copy()->endOfWeek()->utc()],
            'monthly' => [$d->copy()->startOfMonth()->utc(), $d->copy()->endOfMonth()->utc()],
            'yearly'  => [$d->copy()->startOfYear()->utc(),  $d->copy()->endOfYear()->utc()],
            default   => [$d->copy()->startOfWeek()->utc(),  $d->copy()->endOfWeek()->utc()],
        };
    }
}
