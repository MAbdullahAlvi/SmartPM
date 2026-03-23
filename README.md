# 🚀 SmartPM – Smart Project & Team Management SaaS
SmartPM is a full-stack, production-ready SaaS platform designed to manage projects, teams, and tasks efficiently. It provides powerful tools like Kanban boards, real-time time tracking, analytics dashboards, and role-based access control — all built using modern web technologies.
## 🛠 Tech Stack
### Backend
- Laravel 11
- PHP 8.2
- MySQL
- Laravel Sanctum (Token Authentication)
- RESTful API
### Frontend
- React 18
- Vite
- Tailwind CSS
- Chart.js
## ✨ Features
### 🔐 Authentication & Role-Based Access
- Secure login system with Laravel Sanctum
- Three roles: **Admin, Manager, Developer**
- Scoped data access per role
### 📁 Project & Team Management
- Create and manage projects
- Assign team members via name/email search
- Set deadlines and track progress
- Project status management (Active → Completed)
### ✅ Task Management (Kanban Board)
- Drag & Drop Kanban Board
- Columns: Todo, In Progress, Review, Completed
- Task features:
  - Priority levels
  - Assignee
  - Due date
  - Comments
  - File attachments
### ⏱ Work Timer & Time Tracking
- Real-time task timer
- Auto status update on stop
- Multi-session time tracking per task
### 🕐 Work Hours Configuration
- Custom working hours & days per user
- Daily targets & timezone support
- Timer restrictions based on working hours
- Auto-reset unfinished tasks daily
### 📊 Timesheet System
- Daily / Weekly / Monthly / Yearly reports
- Bar charts & donut charts
- Detailed time logs per task/project
### 📈 Analytics Dashboard
- Weekly completion trends (line chart)
- Task status distribution
- Team productivity insights
- Priority breakdown
- Recent activity feed
- Upcoming tasks overview
### 🔔 Notifications
- Real-time in-app notifications
- Task assignment alerts
- Project updates
### 🌙 Dark Mode
- Light/Dark theme toggle
- Persistent user preference
## 💡 What I Learned
- Designing secure APIs using Laravel Sanctum
- Building complex relational systems with Eloquent ORM
- Handling timezone-aware time tracking
- Creating scalable React architecture (Context API)
- Implementing drag-and-drop UI
- Building modern SaaS dashboards with Tailwind CSS
---
## ⚙️ Installation

### Backend Setup
```bash
git clone https://github.com/your-username/smartpm.git
cd smartpm/backend
composer install
cp .env.example .env
php artisan key:generate
php artisan migrate --seed
php artisan serve
