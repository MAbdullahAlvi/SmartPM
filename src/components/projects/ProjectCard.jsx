import { Link } from 'react-router-dom'
import { Calendar, Users, CheckSquare, ArrowUpRight, KanbanSquare } from 'lucide-react'
import Badge from '../common/Badge'
import { format } from 'date-fns'

export default function ProjectCard({ project }) {
  const pct = project.completion_percentage ?? 0

  return (
    <div className="card hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 group flex flex-col gap-4">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl flex items-center justify-center text-white font-bold text-lg shrink-0 shadow-sm"
            style={{ backgroundColor: project.color || '#6366f1' }}>
            {project.name?.[0]?.toUpperCase()}
          </div>
          <div className="min-w-0">
            <h3 className="font-semibold text-slate-900 dark:text-white truncate text-base leading-tight">{project.name}</h3>
            <p className="text-xs text-slate-500 mt-0.5">{project.team?.name}</p>
          </div>
        </div>
        <Badge label={project.status} variant={project.status} />
      </div>

      {project.description && (
        <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2 flex-1 -mt-1">{project.description}</p>
      )}

      {/* Progress */}
      <div>
        <div className="flex justify-between text-xs text-slate-500 mb-1.5">
          <span className="font-medium">Progress</span>
          <span className="font-bold text-slate-700 dark:text-slate-300">{pct}%</span>
        </div>
        <div className="h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
          <div className="h-full rounded-full transition-all duration-700"
            style={{ width:`${pct}%`, backgroundColor: project.color || '#6366f1' }} />
        </div>
      </div>

      {/* Meta */}
      <div className="flex items-center gap-4 text-xs text-slate-400">
        <span className="flex items-center gap-1.5"><CheckSquare size={12} />{project.tasks_count ?? 0} tasks</span>
        <span className="flex items-center gap-1.5"><Users size={12} />{project.members?.length ?? 0}</span>
        {project.deadline && (
          <span className="flex items-center gap-1.5 ml-auto text-slate-500">
            <Calendar size={12} />{format(new Date(project.deadline), 'MMM d')}
          </span>
        )}
      </div>

      {/* Actions */}
      <div className="flex gap-2 pt-1 border-t border-slate-50 dark:border-slate-700">
        <Link to={`/projects/${project.id}`}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-xl transition-colors">
          <ArrowUpRight size={13} /> View Project
        </Link>
        <Link to={`/projects/${project.id}/kanban`}
          className="flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl transition-colors">
          <KanbanSquare size={13} /> Kanban
        </Link>
      </div>
    </div>
  )
}
