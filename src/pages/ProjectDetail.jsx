import { useEffect, useState, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { projectsAPI, tasksAPI, activitiesAPI, timerAPI } from '../api/services'
import Modal from '../components/common/Modal'
import Badge from '../components/common/Badge'
import Avatar from '../components/common/Avatar'
import TaskCard from '../components/tasks/TaskCard'
import { PageLoader } from '../components/common/Spinner'
import { KanbanSquare, Plus, Calendar, Users, UserPlus, Trash2, ArrowLeft, Play, Square, Clock } from 'lucide-react'
import { format } from 'date-fns'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'

const STATUSES    = ['todo','in_progress','review','completed']
const STATUS_LABEL = { todo:'Todo', in_progress:'In Progress', review:'Review', completed:'Completed' }
const STATUS_COLOR = { todo:'#94a3b8', in_progress:'#3b82f6', review:'#a855f7', completed:'#22c55e' }
const EMPTY_TASK   = { title:'', description:'', assigned_to:'', priority:'medium', status:'todo', due_date:'', estimated_hours:'' }

export default function ProjectDetail() {
  const { id }   = useParams()
  const { user } = useAuth()

  const [project, setProject]   = useState(null)
  const [activities, setActivities] = useState([])
  const [loading, setLoading]   = useState(true)
  const [activeTimerTaskId, setActiveTimerTaskId] = useState(null)
  const [timerLoading, setTimerLoading] = useState(null)

  const [showTask, setShowTask]     = useState(false)
  const [showMember, setShowMember] = useState(false)
  const [taskDetail, setTaskDetail] = useState(null)
  const [taskForm, setTaskForm]     = useState(EMPTY_TASK)
  const [saving, setSaving]         = useState(false)
  const [taskErrors, setTaskErrors] = useState({})

  const [memberSearch, setMemberSearch]   = useState('')
  const [memberRole, setMemberRole]       = useState('developer')
  const [searchResults, setSearchResults] = useState([])
  const [searching, setSearching]         = useState(false)

  useEffect(() => { load() }, [id])

  useEffect(() => {
    timerAPI.active().then(({ data }) => {
      if (data.timer?.task?.project_id === parseInt(id)) {
        setActiveTimerTaskId(data.timer.task_id)
      }
    }).catch(() => {})
  }, [id])

  useEffect(() => {
    const h = e => { if (e.detail?.taskId) setActiveTimerTaskId(null) }
    window.addEventListener('timer-stopped', h)
    return () => window.removeEventListener('timer-stopped', h)
  }, [])

  const load = async () => {
    try {
      const [p, a] = await Promise.all([projectsAPI.get(id), activitiesAPI.forProject(id)])
      setProject(p.data.project)
      setActivities(a.data.activities || [])
    } catch { toast.error('Failed to load project') }
    finally { setLoading(false) }
  }

  const doSearch = useCallback(async (q) => {
    if (q.length < 2) { setSearchResults([]); return }
    setSearching(true)
    try {
      const { data } = await projectsAPI.searchUsers(id, q)
      setSearchResults(data.users || [])
    } catch {} finally { setSearching(false) }
  }, [id])

  useEffect(() => {
    const t = setTimeout(() => doSearch(memberSearch), 300)
    return () => clearTimeout(t)
  }, [memberSearch, doSearch])

  const addMember = async (search, role) => {
    setSaving(true)
    try {
      await projectsAPI.addMember(id, { search, role })
      toast.success('Member added!')
      setShowMember(false); setMemberSearch(''); setSearchResults([])
      load()
    } catch (err) {
      toast.error(err.response?.data?.message || 'No user found with that email or name')
    } finally { setSaving(false) }
  }

  const handleCreateTask = async e => {
    e.preventDefault(); setTaskErrors({}); setSaving(true)
    try {
      await tasksAPI.create(id, taskForm)
      toast.success('Task created!')
      setShowTask(false); setTaskForm(EMPTY_TASK); load()
    } catch (err) {
      const d = err.response?.data
      if (d?.errors) setTaskErrors(d.errors)
      else toast.error(d?.message || 'Failed')
    } finally { setSaving(false) }
  }

  const changeStatus = async (taskId, s) => {
    try { await tasksAPI.update(id, taskId, { status: s }); load() } catch {}
  }

  const deleteTask = async taskId => {
    if (!window.confirm('Delete this task?')) return
    try { await tasksAPI.remove(id, taskId); setTaskDetail(null); load() } catch {}
  }

  const startTimer = async taskId => {
    setTimerLoading(taskId)
    try {
      await timerAPI.start(taskId)
      setActiveTimerTaskId(taskId)
      toast.success('Timer started!')
      load()
      window.dispatchEvent(new CustomEvent('timer-started'))
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to start timer'
      toast.error(msg, { duration: 5000 })
    } finally { setTimerLoading(null) }
  }

  const stopTimer = async taskId => {
    // Stop is now handled by ActiveTimer modal which asks for status
    // But also support direct stop from task card
    setTimerLoading(taskId)
    try {
      await timerAPI.stop(taskId)
      setActiveTimerTaskId(null)
      toast.success('Timer stopped!')
      load()
      window.dispatchEvent(new CustomEvent('timer-stopped', { detail: { taskId } }))
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to stop timer')
    } finally { setTimerLoading(null) }
  }

  const setT = k => e => setTaskForm(f => ({ ...f, [k]: e.target.value }))

  if (loading) return <PageLoader />
  if (!project) return <div className="text-center py-20 text-gray-500">Project not found.</div>

  const tasksByStatus = STATUSES.reduce((acc, s) => {
    acc[s] = (project.tasks || []).filter(t => t.status === s); return acc
  }, {})
  const pct = project.completion_percentage ?? 0

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <Link to="/projects" className="mt-1 p-2 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500">
            <ArrowLeft size={18} />
          </Link>
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-bold text-xl shadow-sm shrink-0"
              style={{ backgroundColor: project.color }}>{project.name[0]}</div>
            <div>
              <div className="flex items-center flex-wrap gap-2">
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">{project.name}</h1>
                <Badge label={project.status} variant={project.status} />
              </div>
              {project.description && <p className="text-sm text-gray-500 mt-0.5 max-w-xl">{project.description}</p>}
              <div className="flex items-center gap-4 mt-1 text-xs text-gray-400">
                {project.deadline && <span className="flex items-center gap-1"><Calendar size={11} />Due {format(new Date(project.deadline), 'MMM d, yyyy')}</span>}
                <span className="flex items-center gap-1"><Users size={11} />{project.members?.length} members</span>
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <Link to={`/projects/${id}/kanban`} className="btn-secondary text-sm"><KanbanSquare size={15} /> Kanban</Link>
          <button onClick={() => setShowMember(true)} className="btn-secondary text-sm"><UserPlus size={15} /> Add Member</button>
          <button onClick={() => setShowTask(true)} className="btn-primary text-sm"><Plus size={15} /> New Task</button>
        </div>
      </div>

      {/* Progress */}
      <div className="card py-4">
        <div className="flex justify-between mb-2 text-sm">
          <span className="font-medium text-gray-700 dark:text-gray-300">Progress</span>
          <span className="font-bold text-primary-600">{pct}%</span>
        </div>
        <div className="h-2.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
          <div className="h-full rounded-full transition-all duration-700" style={{ width:`${pct}%`, backgroundColor: project.color }} />
        </div>
        <div className="flex justify-between mt-3 text-xs text-gray-400">
          {STATUSES.map(s => <span key={s}><b className="text-gray-600 dark:text-gray-300">{tasksByStatus[s].length}</b> {STATUS_LABEL[s]}</span>)}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Task columns */}
        <div className="lg:col-span-2 space-y-5">
          {STATUSES.map(s => tasksByStatus[s].length > 0 && (
            <div key={s}>
              <div className="flex items-center gap-2 mb-2.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: STATUS_COLOR[s] }} />
                <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">{STATUS_LABEL[s]}</h3>
                <span className="text-xs text-gray-400 bg-gray-100 dark:bg-gray-700 px-1.5 py-0.5 rounded-full">{tasksByStatus[s].length}</span>
              </div>
              <div className="space-y-2">
                {tasksByStatus[s].map(task => (
                  <div key={task.id} className="relative group">
                    <TaskCard task={task} onClick={() => setTaskDetail(task)} />
                    {task.assigned_to === user?.id && (
                      <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                        {activeTimerTaskId === task.id ? (
                          <button onClick={e => { e.stopPropagation(); stopTimer(task.id) }}
                            disabled={timerLoading === task.id}
                            className="flex items-center gap-1 px-2 py-1 bg-red-500 text-white rounded-lg text-xs font-medium shadow-sm">
                            {timerLoading === task.id ? <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <><Square size={10} /> Stop</>}
                          </button>
                        ) : (
                          <button onClick={e => { e.stopPropagation(); startTimer(task.id) }}
                            disabled={timerLoading === task.id}
                            className="flex items-center gap-1 px-2 py-1 bg-green-500 text-white rounded-lg text-xs font-medium shadow-sm">
                            {timerLoading === task.id ? <span className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <><Play size={10} /> Start</>}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
          {!(project.tasks?.length) && (
            <div className="text-center py-14 text-gray-400">
              <p className="mb-4">No tasks yet.</p>
              <button onClick={() => setShowTask(true)} className="btn-primary mx-auto"><Plus size={15} /> Create First Task</button>
            </div>
          )}
        </div>

        {/* Right sidebar */}
        <div className="space-y-4">
          <div className="card">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-3 text-sm">Team Members</h3>
            <div className="space-y-2.5">
              {project.members?.map(m => (
                <div key={m.id} className="flex items-center gap-2.5">
                  <Avatar name={m.name} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white truncate">{m.name}</p>
                    <p className="text-xs text-gray-500 truncate">{m.email}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-3 text-sm">Activity</h3>
            <div className="space-y-3 max-h-72 overflow-y-auto">
              {activities.slice(0,15).map(a => (
                <div key={a.id} className="flex items-start gap-2">
                  <span className="text-sm shrink-0">
                    {({ project_created:'🚀', task_created:'✅', task_assigned:'👤', task_status_changed:'🔄', comment_added:'💬', timer_started:'⏱', timer_stopped:'⏹' }[a.type] || '📌')}
                  </span>
                  <div>
                    <p className="text-xs text-gray-600 dark:text-gray-400 leading-snug">{a.description}</p>
                    <p className="text-[10px] text-gray-400 mt-0.5">{format(new Date(a.created_at), 'MMM d, h:mm a')}</p>
                  </div>
                </div>
              ))}
              {!activities.length && <p className="text-xs text-gray-400 text-center py-3">No activity yet</p>}
            </div>
          </div>
        </div>
      </div>

      {/* ── Create Task Modal ── */}
      <Modal open={showTask} onClose={() => { setShowTask(false); setTaskErrors({}) }} title="Create Task">
        <form onSubmit={handleCreateTask} className="space-y-4">
          <div>
            <label className="label">Title *</label>
            <input required value={taskForm.title} onChange={setT('title')} className="input" placeholder="Task title" autoFocus />
            {taskErrors.title && <p className="text-xs text-red-500 mt-1">{taskErrors.title[0]}</p>}
          </div>
          <div>
            <label className="label">Description</label>
            <textarea rows={3} value={taskForm.description} onChange={setT('description')} className="input resize-none" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Assign To</label>
              <select value={taskForm.assigned_to} onChange={setT('assigned_to')} className="input">
                <option value="">Unassigned</option>
                {project.members?.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Priority</label>
              <select value={taskForm.priority} onChange={setT('priority')} className="input">
                {['low','medium','high','urgent'].map(p => <option key={p} value={p} className="capitalize">{p}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Status</label>
              <select value={taskForm.status} onChange={setT('status')} className="input">
                {STATUSES.map(s => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Due Date</label>
              <input type="date" value={taskForm.due_date} onChange={setT('due_date')} className="input" />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowTask(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Create Task'}
            </button>
          </div>
        </form>
      </Modal>

      {/* ── Add Member Modal (search by email/name) ── */}
      <Modal open={showMember} onClose={() => { setShowMember(false); setMemberSearch(''); setSearchResults([]) }} title="Add Member to Project">
        <div className="space-y-4">
          <div>
            <label className="label">Search by Name or Email</label>
            <input value={memberSearch} onChange={e => setMemberSearch(e.target.value)}
              className="input" placeholder="Type name or email…" autoFocus autoComplete="off" />
            <p className="text-xs text-gray-400 mt-1">User must have a SmartPM account.</p>
          </div>

          {searching && <p className="text-xs text-gray-400 text-center">Searching…</p>}

          {searchResults.length > 0 && (
            <div className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden divide-y divide-gray-100 dark:divide-gray-700">
              {searchResults.map(u => (
                <button key={u.id} type="button" onClick={() => addMember(u.email, memberRole)}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-primary-50 dark:hover:bg-primary-900/20 transition-colors text-left">
                  <Avatar name={u.name} size="sm" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{u.name}</p>
                    <p className="text-xs text-gray-500">{u.email} · <span className="capitalize">{u.role}</span></p>
                  </div>
                  <span className="text-xs text-primary-600 font-semibold shrink-0">+ Add</span>
                </button>
              ))}
            </div>
          )}

          {memberSearch.length >= 2 && !searching && searchResults.length === 0 && (
            <div className="text-center py-3">
              <p className="text-sm text-gray-500">No users found.</p>
              <button onClick={() => addMember(memberSearch, memberRole)} disabled={saving}
                className="btn-primary mt-3 text-sm">
                {saving ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : `Add "${memberSearch}"`}
              </button>
            </div>
          )}

          <div>
            <label className="label">Role</label>
            <select value={memberRole} onChange={e => setMemberRole(e.target.value)} className="input">
              <option value="developer">Developer</option>
              <option value="manager">Manager</option>
              <option value="viewer">Viewer</option>
            </select>
          </div>

          <div className="flex justify-end">
            <button type="button" onClick={() => setShowMember(false)} className="btn-secondary">Close</button>
          </div>
        </div>
      </Modal>

      {/* ── Task Detail Modal ── */}
      {taskDetail && (
        <Modal open={!!taskDetail} onClose={() => setTaskDetail(null)} title={taskDetail.title} size="lg">
          <div className="space-y-4">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge label={taskDetail.status} variant={taskDetail.status} />
              <Badge label={taskDetail.priority} variant={taskDetail.priority} />
            </div>
            {taskDetail.description && <p className="text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-700 rounded-xl p-3">{taskDetail.description}</p>}
            {taskDetail.assignee && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-gray-500">Assigned:</span>
                <Avatar name={taskDetail.assignee.name} size="xs" />
                <span className="text-sm text-gray-700 dark:text-gray-300">{taskDetail.assignee.name}</span>
              </div>
            )}
            {taskDetail.due_date && <p className="text-sm text-gray-500 flex items-center gap-1.5"><Calendar size={14} /> {format(new Date(taskDetail.due_date), 'MMMM d, yyyy')}</p>}

            {/* Timer control */}
            {taskDetail.assigned_to === user?.id && (
              <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-700 rounded-xl">
                <Clock size={16} className="text-primary-600" />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300 flex-1">Work Timer</span>
                {activeTimerTaskId === taskDetail.id ? (
                  <button onClick={() => { stopTimer(taskDetail.id); setTaskDetail(null) }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-red-500 text-white rounded-lg text-xs font-medium">
                    <Square size={12} /> Stop
                  </button>
                ) : (
                  <button onClick={() => { startTimer(taskDetail.id); setTaskDetail(null) }}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-green-500 text-white rounded-lg text-xs font-medium">
                    <Play size={12} /> Start Timer
                  </button>
                )}
              </div>
            )}

            <div>
              <label className="label">Move to</label>
              <div className="flex gap-2 flex-wrap">
                {STATUSES.map(s => (
                  <button key={s} type="button"
                    onClick={() => { changeStatus(taskDetail.id, s); setTaskDetail(null) }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      taskDetail.status === s ? 'bg-primary-600 text-white border-primary-600'
                        : 'bg-white dark:bg-gray-700 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:border-primary-400'
                    }`}>
                    {STATUS_LABEL[s]}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex gap-3 pt-2 border-t border-gray-100 dark:border-gray-700">
              <button onClick={() => deleteTask(taskDetail.id)} className="btn-danger text-xs py-1.5">
                <Trash2 size={13} /> Delete
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
