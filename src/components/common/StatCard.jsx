import clsx from 'clsx'

const colorMap = {
  indigo: 'stat-indigo',
  emerald:'stat-emerald',
  blue:   'stat-blue',
  red:    'stat-red',
  amber:  'stat-amber',
  purple: 'stat-purple',
}

export default function StatCard({ label, value, icon: Icon, color = 'indigo', sub, trend }) {
  return (
    <div className="card flex flex-col gap-4 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div className={clsx('p-3 rounded-2xl', colorMap[color])}>
          {Icon && <Icon size={22} />}
        </div>
        {trend !== undefined && (
          <span className={clsx('text-xs font-semibold px-2 py-1 rounded-lg', trend >= 0 ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20 dark:text-emerald-400' : 'bg-red-50 text-red-600 dark:bg-red-900/20 dark:text-red-400')}>
            {trend >= 0 ? '+' : ''}{trend}%
          </span>
        )}
      </div>
      <div>
        <p className="text-3xl font-bold text-slate-900 dark:text-white tracking-tight">{value ?? 0}</p>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{label}</p>
        {sub && <p className="text-xs text-slate-400 mt-1">{sub}</p>}
      </div>
    </div>
  )
}
