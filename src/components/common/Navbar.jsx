import { useState, useEffect, useRef } from 'react'
import { Menu, Bell, Sun, Moon, CheckCheck, ListTodo } from 'lucide-react'
import { useTheme } from '../../context/ThemeContext'
import { useAuth } from '../../context/AuthContext'
import { notificationsAPI } from '../../api/services'
import TaskSidebar from './TaskSidebar'
import { formatDistanceToNow } from 'date-fns'

export default function Navbar({ onMenuClick }) {
  const { dark, toggle }    = useTheme()
  const { user }            = useAuth()
  const [notifs, setNotifs] = useState([])
  const [unread, setUnread] = useState(0)
  const [showBell, setShowBell]   = useState(false)
  const [showTasks, setShowTasks] = useState(false)
  const bellRef = useRef(null)

  useEffect(() => {
    loadNotifs()
    const t = setInterval(loadNotifs, 30000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    const h = e => { if (bellRef.current && !bellRef.current.contains(e.target)) setShowBell(false) }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  const loadNotifs = async () => {
    try {
      const { data } = await notificationsAPI.list()
      setNotifs(data.notifications?.data || [])
      setUnread(data.unread_count || 0)
    } catch {}
  }

  const markRead = async id => {
    try {
      await notificationsAPI.markRead(id)
      setNotifs(n => n.map(x => x.id === id ? { ...x, read_at: new Date().toISOString() } : x))
      setUnread(u => Math.max(0, u - 1))
    } catch {}
  }

  const markAll = async () => {
    try {
      await notificationsAPI.markAllRead()
      setNotifs(n => n.map(x => ({ ...x, read_at: new Date().toISOString() })))
      setUnread(0)
    } catch {}
  }

  return (
    <>
      <header className="h-16 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between px-4 md:px-6 shrink-0 z-10">
        <button onClick={onMenuClick} className="lg:hidden p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
          <Menu size={20} />
        </button>

        <div className="flex items-center gap-1.5 ml-auto">
          {/* Dark mode */}
          <button onClick={toggle}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title={dark ? 'Light mode' : 'Dark mode'}>
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {/* Task sidebar toggle */}
          <button onClick={() => setShowTasks(s => !s)}
            className="relative p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="My Tasks">
            <ListTodo size={18} />
          </button>

          {/* Bell */}
          <div className="relative" ref={bellRef}>
            <button onClick={() => setShowBell(o => !o)}
              className="relative p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
              <Bell size={18} />
              {unread > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </button>

            {showBell && (
              <div className="absolute right-0 top-12 w-80 bg-white dark:bg-slate-800 rounded-2xl shadow-2xl shadow-black/10 border border-slate-100 dark:border-slate-700 z-50 overflow-hidden">
                <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-700">
                  <span className="font-semibold text-sm text-slate-800 dark:text-white">Notifications</span>
                  {unread > 0 && (
                    <button onClick={markAll} className="flex items-center gap-1 text-xs text-indigo-600 hover:text-indigo-700 font-medium">
                      <CheckCheck size={13} /> Mark all read
                    </button>
                  )}
                </div>
                <div className="max-h-80 overflow-y-auto divide-y divide-slate-50 dark:divide-slate-700/50">
                  {notifs.length === 0
                    ? <p className="text-sm text-slate-400 text-center py-10">All caught up! 🎉</p>
                    : notifs.slice(0, 10).map(n => (
                      <div key={n.id} onClick={() => !n.read_at && markRead(n.id)}
                        className={`px-4 py-3 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors ${!n.read_at ? 'bg-indigo-50/50 dark:bg-indigo-900/10' : ''}`}>
                        <div className="flex gap-2.5">
                          {!n.read_at && <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-indigo-500 shrink-0" />}
                          <div className={!n.read_at ? '' : 'ml-4'}>
                            <p className="text-sm font-semibold text-slate-800 dark:text-white">{n.title}</p>
                            <p className="text-xs text-slate-500 mt-0.5">{n.message}</p>
                            <p className="text-[10px] text-slate-400 mt-1">{formatDistanceToNow(new Date(n.created_at), { addSuffix: true })}</p>
                          </div>
                        </div>
                      </div>
                    ))
                  }
                </div>
              </div>
            )}
          </div>

          {/* Avatar */}
          <div className="w-9 h-9 rounded-xl bg-indigo-600 flex items-center justify-center text-white font-bold text-sm ml-1 shadow-sm shadow-indigo-200 dark:shadow-indigo-900">
            {user?.name?.[0]?.toUpperCase()}
          </div>
        </div>
      </header>

      {/* Task sidebar panel */}
      <TaskSidebar open={showTasks} onClose={() => setShowTasks(false)} />
    </>
  )
}
