<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Team;
use App\Models\Project;
use App\Models\Task;
use App\Models\Activity;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        // ── Users ──────────────────────────────────────────────────────────────
        $admin = User::create([
            'name'      => 'Admin User',
            'email'     => 'admin@smartpm.com',
            'password'  => Hash::make('password'),
            'role'      => 'admin',
            'job_title' => 'System Administrator',
            'bio'       => 'Platform administrator with full access.',
        ]);

        $manager = User::create([
            'name'      => 'Manager',
            'email'     => 'abdullah@smartpm.com',
            'password'  => Hash::make('password'),
            'role'      => 'manager',
            'job_title' => 'Project Manager',
            'bio'       => 'Experienced project manager.',
        ]);

        $dev1 = User::create([
            'name'      => 'shehroz',
            'email'     => 'shehroz@smartpm.com',
            'password'  => Hash::make('password'),
            'role'      => 'developer',
            'job_title' => 'Frontend Developer',
        ]);

        $dev2 = User::create([
            'name'      => 'Umar',
            'email'     => 'umar@smartpm.com',
            'password'  => Hash::make('password'),
            'role'      => 'developer',
            'job_title' => 'Backend Developer',
        ]);

        $dev3 = User::create([
            'name'      => 'Test',
            'email'     => 'dev3@smartpm.com',
            'password'  => Hash::make('password'),
            'role'      => 'developer',
            'job_title' => 'Full Stack Developer',
        ]);

        // ── Team ───────────────────────────────────────────────────────────────
        $team = Team::create([
            'name'        => 'Engineering Team',
            'description' => 'Core product engineering team.',
            'owner_id'    => $admin->id,
        ]);

        $team->members()->attach($admin->id,   ['role' => 'owner',   'joined_at' => now()]);
        $team->members()->attach($manager->id, ['role' => 'manager', 'joined_at' => now()]);
        $team->members()->attach($dev1->id,    ['role' => 'member',  'joined_at' => now()]);
        $team->members()->attach($dev2->id,    ['role' => 'member',  'joined_at' => now()]);
        $team->members()->attach($dev3->id,    ['role' => 'member',  'joined_at' => now()]);

        // ── Projects ───────────────────────────────────────────────────────────
        $p1 = Project::create([
            'name'        => 'E-Commerce Platform',
            'description' => 'Building a modern e-commerce solution with React and Laravel.',
            'team_id'     => $team->id,
            'created_by'  => $admin->id,
            'status'      => 'active',
            'color'       => '#6366f1',
            'start_date'  => now()->subDays(30),
            'deadline'    => now()->addDays(60),
        ]);

        $p2 = Project::create([
            'name'        => 'Mobile App v2',
            'description' => 'Second version of the mobile app with new features and UI refresh.',
            'team_id'     => $team->id,
            'created_by'  => $manager->id,
            'status'      => 'active',
            'color'       => '#10b981',
            'start_date'  => now()->subDays(15),
            'deadline'    => now()->addDays(45),
        ]);

        $p3 = Project::create([
            'name'        => 'API Integration Hub',
            'description' => 'Third-party API integrations and microservices.',
            'team_id'     => $team->id,
            'created_by'  => $admin->id,
            'status'      => 'completed',
            'color'       => '#f59e0b',
            'start_date'  => now()->subDays(90),
            'deadline'    => now()->subDays(5),
        ]);

        // Attach members to all projects
        foreach ([$p1, $p2, $p3] as $proj) {
            $proj->members()->attach($admin->id,   ['role' => 'manager']);
            $proj->members()->attach($manager->id, ['role' => 'manager']);
            $proj->members()->attach($dev1->id,    ['role' => 'developer']);
            $proj->members()->attach($dev2->id,    ['role' => 'developer']);
            $proj->members()->attach($dev3->id,    ['role' => 'developer']);
        }

        // ── Tasks for Project 1 ────────────────────────────────────────────────
        $assignees = [$dev1->id, $dev2->id, $dev3->id, $manager->id];

        $p1Tasks = [
            ['Design homepage layout',        'todo',        'high',   $dev1->id],
            ['Implement user authentication', 'in_progress', 'urgent', $dev2->id],
            ['Build product catalog API',     'in_progress', 'high',   $dev2->id],
            ['Shopping cart feature',         'todo',        'medium', $dev1->id],
            ['Payment gateway integration',   'review',      'urgent', $dev3->id],
            ['Write unit tests',              'todo',        'medium', $dev3->id],
            ['Setup CI/CD pipeline',          'completed',   'high',   $dev1->id],
            ['Database optimization',         'completed',   'medium', $dev2->id],
            ['SEO implementation',            'todo',        'low',    $dev3->id],
            ['Performance monitoring setup',  'in_progress', 'medium', $manager->id],
        ];

        foreach ($p1Tasks as $i => [$title, $status, $priority, $assignee]) {
            Task::create([
                'title'           => $title,
                'description'     => 'Task: '.$title,
                'project_id'      => $p1->id,
                'created_by'      => $admin->id,
                'assigned_to'     => $assignee,
                'status'          => $status,
                'priority'        => $priority,
                'position'        => $i,
                'due_date'        => now()->addDays(rand(5, 30)),
                'completed_at'    => $status === 'completed' ? now()->subDays(rand(1, 10)) : null,
                'estimated_hours' => rand(2, 16),
            ]);
        }

        // ── Tasks for Project 2 ────────────────────────────────────────────────
        $p2Tasks = [
            ['User onboarding flow',     'todo',        'high',   $dev1->id],
            ['Push notifications',       'in_progress', 'medium', $dev2->id],
            ['Dark mode support',        'review',      'low',    $dev3->id],
            ['App store submission',     'todo',        'urgent', $manager->id],
            ['Performance profiling',    'completed',   'high',   $dev1->id],
            ['Offline mode support',     'todo',        'medium', $dev2->id],
        ];

        foreach ($p2Tasks as $i => [$title, $status, $priority, $assignee]) {
            Task::create([
                'title'        => $title,
                'description'  => 'Mobile task: '.$title,
                'project_id'   => $p2->id,
                'created_by'   => $manager->id,
                'assigned_to'  => $assignee,
                'status'       => $status,
                'priority'     => $priority,
                'position'     => $i,
                'due_date'     => now()->addDays(rand(3, 20)),
                'completed_at' => $status === 'completed' ? now()->subDays(rand(1, 5)) : null,
                'estimated_hours' => rand(2, 12),
            ]);
        }

        // ── Tasks for Project 3 (all completed) ────────────────────────────────
        $p3Tasks = [
            ['Stripe integration',    'completed', 'high',   $dev1->id],
            ['Twilio SMS API',        'completed', 'medium', $dev2->id],
            ['Google OAuth setup',    'completed', 'high',   $dev3->id],
            ['AWS S3 file storage',   'completed', 'medium', $dev1->id],
            ['SendGrid email setup',  'completed', 'low',    $dev2->id],
        ];

        foreach ($p3Tasks as $i => [$title, $status, $priority, $assignee]) {
            Task::create([
                'title'        => $title,
                'description'  => 'Integration: '.$title,
                'project_id'   => $p3->id,
                'created_by'   => $admin->id,
                'assigned_to'  => $assignee,
                'status'       => $status,
                'priority'     => $priority,
                'position'     => $i,
                'due_date'     => now()->subDays(rand(5, 15)),
                'completed_at' => now()->subDays(rand(1, 10)),
                'estimated_hours' => rand(4, 20),
            ]);
        }

        // ── Activities ─────────────────────────────────────────────────────────
        $activities = [
            [$admin->id,   'project_created',    Project::class, $p1->id, 'Admin User created project "E-Commerce Platform"'],
            [$manager->id, 'project_created',    Project::class, $p2->id, 'Sarah Manager created project "Mobile App v2"'],
            [$admin->id,   'project_created',    Project::class, $p3->id, 'Admin User created project "API Integration Hub"'],
            [$dev1->id,    'task_status_changed', Task::class,   7,       'Alex Developer completed task "Setup CI/CD pipeline"'],
            [$manager->id, 'task_assigned',       Task::class,   2,       'Sarah Manager assigned "Implement user authentication" to Jordan Smith'],
            [$dev2->id,    'task_status_changed', Task::class,   8,       'Jordan Smith completed task "Database optimization"'],
        ];

        foreach ($activities as [$userId, $type, $subjectType, $subjectId, $desc]) {
            Activity::create([
                'user_id'      => $userId,
                'type'         => $type,
                'subject_type' => $subjectType,
                'subject_id'   => $subjectId,
                'description'  => $desc,
            ]);
        }

        $this->command->info('✅ Seeded: 5 users, 1 team, 3 projects, 21 tasks');
        $this->command->info('📧 Login: admin@smartpm.com / password');
    }
}
