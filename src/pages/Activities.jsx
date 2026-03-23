import { useEffect, useState } from 'react'
import { activitiesAPI } from '../api/services'
import { PageLoader } from '../components/common/Spinner'
import Avatar from '../components/common/Avatar'
import { Activity } from 'lucide-react'
import { format, isToday, isYesterday } from 'date-fns'

const iconMap = {
  project_created:     { emoji:'🚀', bg:'bg-blue-50 dark:bg-blue-900/20'    },
  project_updated:     { emoji:'✏️',  bg:'bg-gray-50 dark:bg-gray-700'       },
  task_created:        { emoji:'✅', bg:'bg-green-50 dark:bg-green-900/20'   },
  task_assigned:       { emoji:'👤', bg:'bg-purple-50 dark:bg-purple-900/20' },
  task_status_changed: { emoji:'🔄', bg:'bg-yellow-50 dark:bg-yellow-900/20' },
  member_added:        { emoji:'👥', bg:'bg-indigo-50 dark:bg-indigo-900/20' },
  comment_added:       { emoji:'💬', bg:'bg-pink-50 dark:bg-pink-900/20'     },
  team_created:        { emoji:'🏢', bg:'bg-orange-50 dark:bg-orange-900/20' },
}

function dayLabel(dateStr) {
  const d = new Date(dateStr)
  if (isToday(d))     return 'Today'
  if (isYesterday(d)) return 'Yesterday'
  return format(d, 'MMMM d, yyyy')
}

export default function Activities() {
  const [activities, setActivities] = useState([])
  const [loading, setLoading]       = useState(true)

  useEffect(() => {
    activitiesAPI.list()
      .then(({ data }) => {
        const items = data.activities?.data || data.activities || []
        setActivities(Array.isArray(items) ? items : [])
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <PageLoader />

  // Group by date
  const grouped = activities.reduce((acc, a) => {
    const day = format(new Date(a.created_at), 'yyyy-MM-dd')
    if (!acc[day]) acc[day] = []
    acc[day].push(a)
    return acc
  }, {})

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="page-header">
        <h1 className="page-title">Activity Timeline</h1>
        <p className="page-subtitle">All recent activity across your projects and teams</p>
      </div>

      {activities.length === 0 ? (
        <div className="card text-center py-16">
          <Activity size={36} className="mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500 font-medium">No activity yet</p>
          <p className="text-gray-400 text-sm mt-1">Start creating projects and tasks to see activity here.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(grouped).map(([day, items]) => (
            <div key={day}>
              {/* Date divider */}
              <div className="flex items-center gap-3 mb-4">
                <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
                <span className="text-xs font-semibold text-gray-400 uppercase tracking-wide px-2">
                  {dayLabel(day)}
                </span>
                <div className="flex-1 h-px bg-gray-200 dark:bg-gray-700" />
              </div>

              {/* Activity items */}
              <div className="space-y-3">
                {items.map(a => {
                  const meta = iconMap[a.type] || { emoji:'📌', bg:'bg-gray-50 dark:bg-gray-700' }
                  return (
                    <div key={a.id} className="flex items-start gap-4">
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0 ${meta.bg}`}>
                        {meta.emoji}
                      </div>
                      <div className="flex-1 bg-white dark:bg-gray-800 rounded-2xl px-4 py-3 border border-gray-100 dark:border-gray-700 hover:border-primary-100 dark:hover:border-primary-900 transition-colors">
                        <p className="text-sm text-gray-800 dark:text-gray-200 leading-snug">{a.description}</p>
                        <div className="flex items-center justify-between mt-2">
                          {a.user && (
                            <div className="flex items-center gap-1.5">
                              <Avatar name={a.user.name} src={a.user.avatar_url} size="xs" />
                              <span className="text-xs text-gray-500">{a.user.name}</span>
                            </div>
                          )}
                          <span className="text-xs text-gray-400 ml-auto">
                            {format(new Date(a.created_at), 'h:mm a')}
                          </span>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
