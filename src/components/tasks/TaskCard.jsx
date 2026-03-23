import { Calendar, MessageSquare, Paperclip, Clock } from 'lucide-react'
import Badge from '../common/Badge'
import { format, isPast, isToday } from 'date-fns'
import clsx from 'clsx'

const PRI_ACCENT = { low:'border-l-slate-300', medium:'border-l-amber-400', high:'border-l-orange-500', urgent:'border-l-red-500' }

export default function TaskCard({ task, onClick }) {
  const overdue  = task.due_date && isPast(new Date(task.due_date)) && task.status !== 'completed'
  const dueToday = task.due_date && isToday(new Date(task.due_date))
  const hasTime  = task.total_tracked_seconds > 0
  const isActive = !!task.active_timer

  return (
    <div onClick={onClick}
      className={clsx(
        'bg-white dark:bg-slate-800 rounded-xl p-4 shadow-sm border border-slate-100 dark:border-slate-700 border-l-4',
        'hover:shadow-md hover:-translate-y-0.5 transition-all duration-150 cursor-pointer select-none',
        PRI_ACCENT[task.priority] || 'border-l-slate-300',
        isActive && 'ring-1 ring-red-300 dark:ring-red-700'
      )}>
      {/* Active timer indicator */}
      {isActive && (
        <div className="flex items-center gap-1.5 mb-2">
          <div className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
          <span className="text-xs text-red-500 font-semibold">Recording...</span>
        </div>
      )}

      <p className="text-sm font-semibold text-slate-900 dark:text-white line-clamp-2 mb-2.5 leading-snug">{task.title}</p>

      <div className="flex items-center gap-1.5 mb-3 flex-wrap">
        <Badge label={task.priority} variant={task.priority} />
        {task.status === 'completed' && <Badge label="done" variant="completed" />}
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 text-xs text-slate-400">
          {task.comments?.length > 0 && (
            <span className="flex items-center gap-1"><MessageSquare size={11} />{task.comments.length}</span>
          )}
          {task.files?.length > 0 && (
            <span className="flex items-center gap-1"><Paperclip size={11} />{task.files.length}</span>
          )}
          {/* Total tracked time */}
          {hasTime && (
            <span className="flex items-center gap-1 text-indigo-500 font-medium">
              <Clock size={11} />{task.total_tracked_human}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {task.due_date && (
            <span className={clsx('text-xs flex items-center gap-1 font-medium',
              overdue ? 'text-red-500' : dueToday ? 'text-amber-500' : 'text-slate-400')}>
              <Calendar size={11} />{format(new Date(task.due_date), 'MMM d')}
            </span>
          )}
          {task.assignee && (
            <div className="w-6 h-6 rounded-lg bg-indigo-600 flex items-center justify-center text-white text-[10px] font-bold shadow-sm"
              title={task.assignee.name}>
              {task.assignee.name?.[0]?.toUpperCase()}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
