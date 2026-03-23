import { useEffect, useState } from 'react'
import { timerAPI } from '../api/services'
import { PageLoader } from '../components/common/Spinner'
import { ChevronLeft, ChevronRight, Clock, TrendingUp, Calendar, Download } from 'lucide-react'
import { format, addDays, addWeeks, addMonths, addYears, subDays, subWeeks, subMonths, subYears } from 'date-fns'
import { Bar, Doughnut } from 'react-chartjs-2'
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  ArcElement, Tooltip, Legend,
} from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend)

const PERIODS = [
  { key: 'daily',   label: 'Day'   },
  { key: 'weekly',  label: 'Week'  },
  { key: 'monthly', label: 'Month' },
  { key: 'yearly',  label: 'Year'  },
]

function navigate(period, date, dir) {
  const d = new Date(date)
  const fns = {
    daily:   dir > 0 ? addDays   : subDays,
    weekly:  dir > 0 ? addWeeks  : subWeeks,
    monthly: dir > 0 ? addMonths : subMonths,
    yearly:  dir > 0 ? addYears  : subYears,
  }
  return format(fns[period](d, 1), 'yyyy-MM-dd')
}

function secs(s) {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60)
  return `${h}h ${m}m`
}

export default function Timesheet() {
  const [period, setPeriod]   = useState('weekly')
  const [date, setDate]       = useState(format(new Date(), 'yyyy-MM-dd'))
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [period, date])

  const load = async () => {
    setLoading(true)
    try {
      const { data: d } = await timerAPI.timesheet(period, date)
      setData(d)
    } catch {}
    finally { setLoading(false) }
  }

  const pct = data
    ? Math.min(100, Math.round((data.total_seconds / ((data.config?.daily_hours_target || 8) * 3600 * (data.by_day?.length || 1))) * 100))
    : 0

  const barChart = data ? {
    labels: data.by_day.map(d => format(new Date(d.date), period === 'yearly' ? 'MMM' : 'EEE d')),
    datasets: [{
      label: 'Hours Worked',
      data: data.by_day.map(d => +(d.total_seconds / 3600).toFixed(2)),
      backgroundColor: '#6366f1',
      borderRadius: 8,
    }, {
      label: 'Target',
      data: data.by_day.map(() => data.config?.daily_hours_target || 8),
      backgroundColor: '#e0e7ff',
      borderRadius: 8,
    }],
  } : null

  const donutChart = data && data.by_project.length > 0 ? {
    labels: data.by_project.map(p => p.project_name),
    datasets: [{
      data: data.by_project.map(p => +(p.total_seconds / 3600).toFixed(2)),
      backgroundColor: data.by_project.map(p => p.project_color || '#6366f1'),
      borderWidth: 0,
    }],
  } : null

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="page-header mb-0">
          <h1 className="page-title flex items-center gap-2">
            <Clock size={22} className="text-primary-600" /> Timesheet
          </h1>
          <p className="page-subtitle">Your tracked work hours</p>
        </div>

        {/* Period selector */}
        <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 p-1 rounded-xl">
          {PERIODS.map(p => (
            <button key={p.key} onClick={() => { setPeriod(p.key); setDate(format(new Date(), 'yyyy-MM-dd')) }}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${
                period === p.key ? 'bg-white dark:bg-gray-700 text-primary-600 shadow-sm' : 'text-gray-500 hover:text-gray-700 dark:hover:text-gray-300'
              }`}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Date navigation */}
      <div className="flex items-center justify-between card py-3">
        <button onClick={() => setDate(navigate(period, date, -1))}
          className="btn-ghost p-2"><ChevronLeft size={18} /></button>
        <div className="text-center">
          <p className="font-semibold text-gray-900 dark:text-white">
            {data ? `${format(new Date(data.start), 'MMM d')} – ${format(new Date(data.end), 'MMM d, yyyy')}` : '...'}
          </p>
          <p className="text-xs text-gray-500 capitalize">{period} view</p>
        </div>
        <button onClick={() => setDate(navigate(period, date, 1))}
          className="btn-ghost p-2"><ChevronRight size={18} /></button>
      </div>

      {loading ? <PageLoader /> : !data ? (
        <p className="text-center text-gray-500 py-10">Failed to load timesheet</p>
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="card text-center">
              <p className="text-2xl font-bold text-primary-600">{data.total_human}</p>
              <p className="text-xs text-gray-500 mt-1">Total Tracked</p>
            </div>
            <div className="card text-center">
              <p className="text-2xl font-bold text-green-600">{pct}%</p>
              <p className="text-xs text-gray-500 mt-1">Of Target</p>
            </div>
            <div className="card text-center">
              <p className="text-2xl font-bold text-gray-900 dark:text-white">{data.by_day.length}</p>
              <p className="text-xs text-gray-500 mt-1">Days Logged</p>
            </div>
            <div className="card text-center">
              <p className="text-2xl font-bold text-indigo-600">{data.by_project.length}</p>
              <p className="text-xs text-gray-500 mt-1">Projects</p>
            </div>
          </div>

          {/* Progress bar */}
          <div className="card">
            <div className="flex justify-between text-sm mb-2">
              <span className="font-medium text-gray-700 dark:text-gray-300">Progress toward target</span>
              <span className="font-bold text-primary-600">{pct}%</span>
            </div>
            <div className="h-3 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-700 ${pct >= 100 ? 'bg-green-500' : pct >= 75 ? 'bg-primary-500' : pct >= 50 ? 'bg-yellow-500' : 'bg-red-400'}`}
                style={{ width: `${Math.min(100, pct)}%` }} />
            </div>
            <p className="text-xs text-gray-400 mt-1">
              {data.total_human} of {secs((data.config?.daily_hours_target || 8) * 3600 * Math.max(1, data.by_day.length))} target
            </p>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {barChart && (
              <div className="card lg:col-span-2">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-4 text-sm">Hours per Day</h3>
                <div className="h-48">
                  <Bar data={barChart} options={{
                    responsive: true, maintainAspectRatio: false,
                    plugins: { legend: { position: 'top', labels: { font: { size: 11 } } } },
                    scales: {
                      x: { grid: { display: false } },
                      y: { beginAtZero: true, ticks: { callback: v => v+'h' } },
                    },
                  }} />
                </div>
              </div>
            )}
            {donutChart && (
              <div className="card">
                <h3 className="font-semibold text-gray-900 dark:text-white mb-4 text-sm">By Project</h3>
                <div className="h-36 flex items-center justify-center">
                  <Doughnut data={donutChart} options={{ responsive: true, maintainAspectRatio: false, cutout: '65%', plugins: { legend: { display: false } } }} />
                </div>
                <div className="space-y-1.5 mt-3">
                  {data.by_project.map((p, i) => (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: p.project_color }} />
                        <span className="text-gray-600 dark:text-gray-400 truncate max-w-24">{p.project_name}</span>
                      </div>
                      <span className="font-medium text-gray-900 dark:text-white">{p.total_human}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Detailed entries */}
          <div className="card">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-4 text-sm flex items-center gap-2">
              <Calendar size={15} className="text-primary-600" /> Detailed Log
            </h3>
            {data.by_day.length === 0 ? (
              <p className="text-center text-gray-500 text-sm py-8">No time logged in this period.</p>
            ) : (
              <div className="space-y-4">
                {data.by_day.map(day => (
                  <div key={day.date}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                        {format(new Date(day.date), 'EEEE, MMMM d')}
                      </span>
                      <span className="text-sm font-bold text-primary-600">{day.total_human}</span>
                    </div>
                    <div className="space-y-1.5 pl-3 border-l-2 border-gray-100 dark:border-gray-700">
                      {day.entries.map(e => (
                        <div key={e.id} className="flex items-center justify-between py-2 px-3 bg-gray-50 dark:bg-gray-700/50 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
                          <div className="flex items-center gap-2 min-w-0">
                            <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: e.project_color || '#6366f1' }} />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">{e.task_title}</p>
                              <p className="text-xs text-gray-500">{e.project_name}</p>
                            </div>
                          </div>
                          <div className="text-right shrink-0 ml-3">
                            <p className="text-sm font-bold text-gray-900 dark:text-white font-mono">{e.duration_human}</p>
                            <p className="text-xs text-gray-400">
                              {e.started_at ? format(new Date(e.started_at), 'HH:mm') : ''} –{' '}
                              {e.stopped_at ? format(new Date(e.stopped_at), 'HH:mm') : 'running'}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}
