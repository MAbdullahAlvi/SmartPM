import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { FolderKanban, CheckSquare, TrendingUp, AlertTriangle, Clock, Users } from 'lucide-react'
import { dashboardAPI } from '../api/services'
import StatCard from '../components/common/StatCard'
import Badge from '../components/common/Badge'
import Avatar from '../components/common/Avatar'
import { PageLoader } from '../components/common/Spinner'
import { format } from 'date-fns'
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement, PointElement,
  LineElement, ArcElement, Title, Tooltip, Legend, Filler,
} from 'chart.js'
import { Bar, Doughnut, Line } from 'react-chartjs-2'

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, Title, Tooltip, Legend, Filler)

const chartFont = { family: 'Inter, system-ui, sans-serif', size: 12 }

function useDark() {
  return document.documentElement.classList.contains('dark')
}

const gridColor = () => useDark() ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)'
const tickColor = () => useDark() ? '#9ca3af' : '#6b7280'

const activityIcons = {
  project_created: '🚀', project_updated: '✏️',
  task_created: '✅', task_assigned: '👤',
  task_status_changed: '🔄', member_added: '👥', comment_added: '💬',
}

export default function Dashboard() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    dashboardAPI.get()
      .then(({ data }) => setData(data))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <PageLoader />
  if (!data)   return <p className="text-center text-gray-500 py-20">Failed to load dashboard.</p>

  const {
    stats, tasks_by_status, tasks_by_priority, weekly_completion,
    recent_activities, recent_projects, upcoming_tasks, team_productivity,
  } = data

  // Build last 7 day labels
  const last7 = [...Array(7)].map((_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i)); return d
  })
  const weeklyData = last7.map(d => {
    const key = format(d, 'yyyy-MM-dd')
    return weekly_completion.find(w => w.date === key)?.count || 0
  })

  const lineChart = {
    labels: last7.map(d => format(d, 'EEE')),
    datasets: [{
      label: 'Completed',
      data: weeklyData,
      borderColor: '#6366f1',
      backgroundColor: 'rgba(99,102,241,0.08)',
      fill: true, tension: 0.4, pointRadius: 4,
      pointBackgroundColor: '#6366f1',
    }],
  }

  const donutChart = {
    labels: ['Todo', 'In Progress', 'Review', 'Completed'],
    datasets: [{
      data: [tasks_by_status.todo||0, tasks_by_status.in_progress||0, tasks_by_status.review||0, tasks_by_status.completed||0],
      backgroundColor: ['#94a3b8','#3b82f6','#a855f7','#22c55e'],
      borderWidth: 0, hoverOffset: 4,
    }],
  }

  const priorityChart = {
    labels: ['Low','Medium','High','Urgent'],
    datasets: [{
      data: [tasks_by_priority.low||0, tasks_by_priority.medium||0, tasks_by_priority.high||0, tasks_by_priority.urgent||0],
      backgroundColor: ['#94a3b8','#f59e0b','#f97316','#ef4444'],
      borderRadius: 8, borderSkipped: false,
    }],
  }

  const productivityChart = {
    labels: team_productivity.map(u => u.name.split(' ')[0]),
    datasets: [
      { label: 'Total',     data: team_productivity.map(u => u.total_tasks),     backgroundColor: '#e0e7ff', borderRadius: 6 },
      { label: 'Completed', data: team_productivity.map(u => u.completed_tasks),  backgroundColor: '#6366f1', borderRadius: 6 },
    ],
  }

  const baseOpts = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
  }

  const scaleOpts = {
    x: { grid: { color: gridColor() }, ticks: { color: tickColor(), font: chartFont } },
    y: { grid: { color: gridColor() }, ticks: { color: tickColor(), font: chartFont } },
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="page-header">
        <h1 className="page-title">Dashboard</h1>
        <p className="page-subtitle">Here's what's happening with your projects today.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total Projects"  value={stats.total_projects}   icon={FolderKanban}  color="indigo" />
        <StatCard label="Active Projects" value={stats.active_projects}  icon={TrendingUp}    color="green" />
        <StatCard label="My Open Tasks"   value={stats.my_tasks}         icon={CheckSquare}   color="blue" />
        <StatCard label="Overdue Tasks"   value={stats.overdue_tasks}    icon={AlertTriangle} color="red" />
      </div>

      {/* Charts row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card lg:col-span-2">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Task Completions — Last 7 Days</h3>
          <div className="h-52">
            <Line data={lineChart} options={{ ...baseOpts, scales: scaleOpts }} />
          </div>
        </div>
        <div className="card">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Tasks by Status</h3>
          <div className="h-40 flex items-center justify-center">
            <Doughnut data={donutChart} options={{ ...baseOpts, cutout: '68%' }} />
          </div>
          <div className="grid grid-cols-2 gap-1.5 mt-3">
            {donutChart.labels.map((l, i) => (
              <div key={l} className="flex items-center gap-1.5 text-xs text-gray-500">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: donutChart.datasets[0].backgroundColor[i] }} />
                {l}: <strong>{donutChart.datasets[0].data[i]}</strong>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Charts row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <Users size={16} className="text-primary-500" />
            <h3 className="font-semibold text-gray-900 dark:text-white">Team Productivity</h3>
          </div>
          <div className="h-52">
            <Bar data={productivityChart} options={{ ...baseOpts, plugins: { legend: { display: true, position: 'top', labels: { font: chartFont, color: tickColor() } } }, scales: scaleOpts }} />
          </div>
        </div>
        <div className="card">
          <h3 className="font-semibold text-gray-900 dark:text-white mb-4">Tasks by Priority</h3>
          <div className="h-52">
            <Bar data={priorityChart} options={{ ...baseOpts, indexAxis: 'y', scales: { x: scaleOpts.x, y: { ...scaleOpts.y, grid: { display: false } } } }} />
          </div>
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Recent projects */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900 dark:text-white">Recent Projects</h3>
            <Link to="/projects" className="text-sm text-primary-600 hover:underline">View all</Link>
          </div>
          <div className="space-y-2">
            {recent_projects.map(p => (
              <Link key={p.id} to={`/projects/${p.id}`}
                className="flex items-center gap-3 p-3 rounded-xl hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors group">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-sm font-bold shrink-0"
                  style={{ backgroundColor: p.color }}>
                  {p.name[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{p.name}</p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <div className="flex-1 h-1 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                      <div className="h-full rounded-full" style={{ width: `${p.completion_percentage}%`, backgroundColor: p.color }} />
                    </div>
                    <span className="text-xs text-gray-400">{p.completion_percentage}%</span>
                  </div>
                </div>
                <Badge label={p.status} variant={p.status} />
              </Link>
            ))}
            {recent_projects.length === 0 && <p className="text-sm text-gray-500 text-center py-4">No projects yet</p>}
          </div>
        </div>

        {/* Activity feed */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900 dark:text-white">Recent Activity</h3>
            <Link to="/activities" className="text-sm text-primary-600 hover:underline">View all</Link>
          </div>
          <div className="space-y-3">
            {recent_activities.map(a => (
              <div key={a.id} className="flex items-start gap-3">
                <span className="text-base leading-none mt-0.5 shrink-0">{activityIcons[a.type] || '📌'}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-1">{a.description}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{format(new Date(a.created_at), 'MMM d, h:mm a')}</p>
                </div>
              </div>
            ))}
            {recent_activities.length === 0 && <p className="text-sm text-gray-500 text-center py-4">No activity yet</p>}
          </div>
        </div>
      </div>

      {/* Upcoming tasks */}
      {upcoming_tasks.length > 0 && (
        <div className="card">
          <div className="flex items-center gap-2 mb-4">
            <Clock size={16} className="text-primary-500" />
            <h3 className="font-semibold text-gray-900 dark:text-white">My Upcoming Tasks</h3>
          </div>
          <div className="space-y-2">
            {upcoming_tasks.map(t => (
              <div key={t.id} className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl">
                <Badge label={t.priority} variant={t.priority} />
                <span className="flex-1 text-sm text-gray-800 dark:text-gray-200 truncate">{t.title}</span>
                <span className="text-xs text-gray-500 hidden sm:block">{t.project?.name}</span>
                {t.due_date && <span className="text-xs text-gray-400">{format(new Date(t.due_date), 'MMM d')}</span>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
