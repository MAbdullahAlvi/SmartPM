import { NavLink, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard, FolderKanban, Users, Activity,
  User, LogOut, Zap, X, Clock, FileText, ChevronRight
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const NAV_MAIN = [
  { to: '/dashboard',  icon: LayoutDashboard, label: 'Dashboard'  },
  { to: '/projects',   icon: FolderKanban,    label: 'Projects'   },
  { to: '/teams',      icon: Users,           label: 'Teams'      },
]
const NAV_TIME = [
  { to: '/timesheet',   icon: FileText, label: 'Timesheet'   },
  { to: '/work-config', icon: Clock,    label: 'Work Hours'  },
]
const NAV_OTHER = [
  { to: '/activities', icon: Activity, label: 'Activities' },
  { to: '/profile',    icon: User,     label: 'Profile'    },
]

function NavItem({ to, icon: Icon, label, onClose }) {
  return (
    <NavLink to={to} onClick={onClose}
      className={({ isActive }) => clsx(
        'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 group',
        isActive
          ? 'bg-indigo-600 text-white shadow-sm'
          : 'text-slate-400 hover:text-white hover:bg-white/8'
      )}>
      <Icon size={17} className="shrink-0" />
      <span className="flex-1">{label}</span>
      <ChevronRight size={13} className="opacity-0 group-hover:opacity-50 transition-opacity" />
    </NavLink>
  )
}

function NavGroup({ label, items, onClose }) {
  return (
    <div className="mb-2">
      <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-600 px-3 mb-1">{label}</p>
      <div className="space-y-0.5">
        {items.map(item => <NavItem key={item.to} {...item} onClose={onClose} />)}
      </div>
    </div>
  )
}

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = async () => {
    await logout()
    toast.success('Logged out successfully')
    navigate('/login')
  }

  return (
    <aside className={clsx(
      'fixed inset-y-0 left-0 z-30 w-64 flex flex-col',
      'transition-transform duration-300 lg:relative lg:translate-x-0',
      open ? 'translate-x-0' : '-translate-x-full'
    )} style={{ background: '#0f172a' }}>

      {/* Logo */}
      <div className="flex items-center justify-between h-16 px-5 border-b border-white/5 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-indigo-900">
            <Zap size={16} className="text-white" />
          </div>
          <div>
            <span className="font-bold text-white text-base tracking-tight">SmartPM</span>
            <span className="text-[10px] text-slate-500 block -mt-0.5">Project Management</span>
          </div>
        </div>
        <button onClick={onClose} className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-white hover:bg-white/10">
          <X size={16} />
        </button>
      </div>

      {/* Nav */}
      <nav className="flex-1 py-5 px-3 overflow-y-auto space-y-4">
        <NavGroup label="Main"      items={NAV_MAIN}  onClose={onClose} />
        <NavGroup label="Time"      items={NAV_TIME}  onClose={onClose} />
        <NavGroup label="Other"     items={NAV_OTHER} onClose={onClose} />
      </nav>

      {/* User */}
      <div className="px-3 pb-4 border-t border-white/5 pt-3 shrink-0">
        <div className="flex items-center gap-3 px-2 mb-2">
          <div className="w-8 h-8 rounded-xl bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold text-sm shrink-0">
            {user?.name?.[0]?.toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
            <p className="text-xs text-slate-500 capitalize">{user?.role}</p>
          </div>
        </div>
        <button onClick={handleLogout}
          className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-xl transition-colors">
          <LogOut size={14} /> Sign out
        </button>
      </div>
    </aside>
  )
}
