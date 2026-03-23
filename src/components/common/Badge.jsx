import clsx from 'clsx'

const P = {
  todo:        'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
  in_progress: 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  review:      'bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  completed:   'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  active:      'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  on_hold:     'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  cancelled:   'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  low:         'bg-slate-100 text-slate-500 dark:bg-slate-700 dark:text-slate-400',
  medium:      'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400',
  high:        'bg-orange-50 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  urgent:      'bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-400',
  admin:       'bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  manager:     'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  developer:   'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400',
  owner:       'bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400',
  member:      'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
}

export default function Badge({ label, variant }) {
  const key = (variant || label || '').toString().toLowerCase().replace(/ /g,'_')
  return (
    <span className={clsx('badge', P[key] || 'bg-slate-100 text-slate-600')}>
      {(label||'').toString().replace(/_/g,' ')}
    </span>
  )
}
