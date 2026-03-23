<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\API\AuthController;
use App\Http\Controllers\API\TeamController;
use App\Http\Controllers\API\ProjectController;
use App\Http\Controllers\API\TaskController;
use App\Http\Controllers\API\DashboardController;
use App\Http\Controllers\API\NotificationController;
use App\Http\Controllers\API\ActivityController;
use App\Http\Controllers\API\TimerController;

// Public
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login',    [AuthController::class, 'login']);

// Protected
Route::middleware('auth:sanctum')->group(function () {

    // Auth
    Route::post('/logout',  [AuthController::class, 'logout']);
    Route::get('/me',       [AuthController::class, 'me']);
    Route::post('/profile', [AuthController::class, 'updateProfile']);
    Route::put('/password', [AuthController::class, 'changePassword']);

    // Dashboard
    Route::get('/dashboard', [DashboardController::class, 'index']);

    // Teams
    Route::apiResource('teams', TeamController::class);
    Route::post('/teams/{team}/members',           [TeamController::class, 'addMember']);
    Route::delete('/teams/{team}/members/{user}',  [TeamController::class, 'removeMember']);

    // Projects
    Route::apiResource('projects', ProjectController::class);
    Route::post('/projects/{project}/members',         [ProjectController::class, 'addMember']);
    Route::get('/projects/{project}/search-users',     [ProjectController::class, 'searchUsers']);

    // Tasks
    Route::get   ('/projects/{project}/tasks',                       [TaskController::class, 'index']);
    Route::post  ('/projects/{project}/tasks',                       [TaskController::class, 'store']);
    Route::post  ('/projects/{project}/tasks/reorder',               [TaskController::class, 'reorder']);
    Route::get   ('/projects/{project}/tasks/{task}',                [TaskController::class, 'show']);
    Route::put   ('/projects/{project}/tasks/{task}',                [TaskController::class, 'update']);
    Route::delete('/projects/{project}/tasks/{task}',                [TaskController::class, 'destroy']);
    Route::post  ('/projects/{project}/tasks/{task}/comments',       [TaskController::class, 'addComment']);
    Route::post  ('/projects/{project}/tasks/{task}/files',          [TaskController::class, 'uploadFile']);

    // Timers
    Route::post('/tasks/{task}/timer/start',   [TimerController::class, 'start']);
    Route::post('/tasks/{task}/timer/stop',    [TimerController::class, 'stop']);
    Route::get ('/tasks/{task}/timers',        [TimerController::class, 'forTask']);
    Route::get ('/timer/active',               [TimerController::class, 'active']);
    Route::post('/timer/end-of-day',           [TimerController::class, 'endOfDayStop']);

    // Work Hours Config
    Route::get ('/work-config',  [TimerController::class, 'getConfig']);
    Route::post('/work-config',  [TimerController::class, 'saveConfig']);

    // Timesheet
    Route::get('/timesheet', [TimerController::class, 'timesheet']);

    // Notifications
    Route::get   ('/notifications',                      [NotificationController::class, 'index']);
    Route::post  ('/notifications/read-all',             [NotificationController::class, 'markAllRead']);
    Route::post  ('/notifications/{notification}/read',  [NotificationController::class, 'markRead']);
    Route::delete('/notifications/{notification}',       [NotificationController::class, 'destroy']);

    // Activities
    Route::get('/activities',                      [ActivityController::class, 'index']);
    Route::get('/projects/{projectId}/activities', [ActivityController::class, 'forProject']);
});
