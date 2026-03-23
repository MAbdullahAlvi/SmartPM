import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { X, CheckCircle, Clock, Eye, Circle, ChevronRight } from 'lucide-react'
import { tasksAPI, projectsAPI } from '../../api/services'
import { useAuth } from '../../context/AuthContext'
import Badge from './Badge'
import clsx from 'clsx'

const STATUS_CONFIG = {
  in_progress: { label: 'In Progress', icon: Clock,        color: 'text-blue-500',    bg: 'bg-blue-50 dark:bg-blue-900/20'    },
  review:      { label: 'In Review',   icon: Eye,          color: 'text-purple-500',  bg: 'bg-purple-50 dark:bg-purple-900/20' },
  completed:   { label: 'Completed',   icon: CheckCircle,  color: 'text-emerald-500', bg: 'bg-emerald-50 dark:bg-emerald-900/20' },
  todo:        { label: 'To Do',       icon: Circle,       color: 'text-slate-400',   bg: 'bg-slate-50 dark:bg-slate-700/50'   },
}

export default function TaskSidebar({ open, onClose }) {
  const { user }             = useAuth()
  const [tasks, setTasks]    = useState([])
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState('in_progress')

  useEffect(() => {
    if (open) load()
  }, [open])

  useEffect(() => {
    const h = () => load()
    window.addEventListener('timer-stopped', h)
    window.addEventListener('timer-started', h)
    return () => { window.removeEventListener('timer-stopped', h); window.removeEventListener('timer-started', h) }
  }, [])

  const load = async () => {
    setLoading(true)
    try {
      // Get all projects user is part of
      const { data: pd } = await projectsAPI.list()
      const projects = pd.projects || []
      const allTasks = []
      for (const proj of projects) {
        try {
          const { data: td } = await tasksAPI.list(proj.id)
          const myTasks = (td.tasks || []).filter(t =>
            user?.role === 'developer'
              ? t.assigned_to === user?.id
              : true
          ).map(t => ({ ...t, project_name: proj.name, project_color: proj.color, project_id: proj.id }))
          allTasks.push(...myTasks)
        } catch {}
      }
      setTasks(allTasks)
    } catch {}
    finally { setLoading(false) }
  }

  const grouped = tasks.reduce((acc, t) => {
    if (!acc[t.status]) acc[t.status] = []
    acc[t.status].push(t)
    return acc
  }, {})

  const counts = {
    in_progress: grouped.in_progress?.length || 0,
    review:      grouped.review?.length || 0,
    completed:   grouped.completed?.length || 0,
    todo:        grouped.todo?.length || 0,
  }

  return (
    <>
      {open && <div className="fixed inset-0 z-30 bg-black/30 backdrop-blur-sm lg:hidden" onClick={onClose} />}
      <div className={clsx(
        'fixed right-0 top-0 h-full w-80 z-40 flex flex-col',
        'bg-white dark:bg-slate-900 border-l border-slate-100 dark:border-slate-800 shadow-2xl',
        'transition-transform duration-300',
        open ? 'translate-x-0' : 'translate-x-full'
      )}>
        {/* Header */}
        <div className="flex items-center justify-between px-5 h-16 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <h2 className="font-semibold text-slate-900 dark:text-white">My Tasks</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700">
            <X size={16} />
          </button>
        </div>

        {/* Status tabs */}
        <div className="flex border-b border-slate-100 dark:border-slate-800 shrink-0">
          {Object.entries(STATUS_CONFIG).map(([status, cfg]) => {
            const Icon = cfg.icon
            return (
              <button key={status} onClick={() => setActiveTab(status)}
                className={clsx(
                  'flex-1 flex flex-col items-center py-3 text-xs font-semibold transition-colors border-b-2',
                  activeTab === status
                    ? `border-indigo-600 text-indigo-600 dark:text-indigo-400 ${cfg.bg}`
                    : 'border-transparent text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                )}>
                <Icon size={14} className="mb-1" />
                <span className="hidden sm:block truncate">{counts[status]}</span>
              </button>
            )
          })}
        </div>

        {/* Task list */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center h-32">
              <span className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : !grouped[activeTab]?.length ? (
            <div className="text-center py-12 px-4">
              {(() => { const Ic = STATUS_CONFIG[activeTab].icon; return <Ic size={32} className="mx-auto text-slate-300 mb-3" /> })()}
              <p className="text-sm text-slate-400">No {STATUS_CONFIG[activeTab].label.toLowerCase()} tasks</p>
            </div>
          ) : (
            <div className="p-3 space-y-2">
              {grouped[activeTab].map(task => (
                <Link key={task.id} to={`/projects/${task.project_id}`}
                  onClick={onClose}
                  className="block p-3 rounded-xl border border-slate-100 dark:border-slate-700 hover:border-indigo-200 dark:hover:border-indigo-800 hover:bg-indigo-50/30 dark:hover:bg-indigo-900/10 transition-all group">
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <p className="text-sm font-medium text-slate-800 dark:text-slate-200 line-clamp-2 flex-1">{task.title}</p>
                    <ChevronRight size={14} className="text-slate-300 group-hover:text-indigo-400 shrink-0 mt-0.5 transition-colors" />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: task.project_color || '#6366f1' }} />
                    <span className="text-xs text-slate-500 truncate flex-1">{task.project_name}</span>
                    <Badge label={task.priority} variant={task.priority} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Footer summary */}
        <div className="px-4 py-3 border-t border-slate-100 dark:border-slate-800 shrink-0">
          <div className="grid grid-cols-4 gap-2">
            {Object.entries(STATUS_CONFIG).map(([status, cfg]) => {
              const Icon = cfg.icon
              return (
                <button key={status} onClick={() => setActiveTab(status)}
                  className={clsx('flex flex-col items-center p-2 rounded-xl transition-colors', activeTab === status ? cfg.bg : 'hover:bg-slate-50 dark:hover:bg-slate-800')}>
                  <Icon size={14} className={cfg.color} />
                  <span className="text-[10px] font-bold text-slate-700 dark:text-slate-300 mt-0.5">{counts[status]}</span>
                  <span className="text-[9px] text-slate-400 truncate w-full text-center">{cfg.label.split(' ')[0]}</span>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </>
  )
}
