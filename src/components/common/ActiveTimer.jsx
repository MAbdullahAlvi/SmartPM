import { useState, useEffect, useRef } from 'react'
import { timerAPI, tasksAPI } from '../../api/services'
import { Square, ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import Modal from './Modal'

const MOVE_OPTIONS = [
  { status: 'todo',        label: 'Move to To Do',     color: 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-200' },
  { status: 'review',      label: 'Move to Review',    color: 'bg-purple-50 text-purple-700 hover:bg-purple-100 dark:bg-purple-900/30 dark:text-purple-300' },
  { status: 'completed',   label: 'Mark as Complete',  color: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/30 dark:text-emerald-300' },
]

export default function ActiveTimer() {
  const [timer, setTimer]       = useState(null)
  const [elapsed, setElapsed]   = useState(0)
  const [showStop, setShowStop] = useState(false)
  const [stopping, setStopping] = useState(false)
  const iRef = useRef(null)

  useEffect(() => {
    load()
    const p = setInterval(load, 30000)
    return () => clearInterval(p)
  }, [])

  useEffect(() => {
    const h = () => load()
    window.addEventListener('timer-started', h)
    return () => window.removeEventListener('timer-started', h)
  }, [])

  useEffect(() => {
    if (timer && !timer.stopped_at) {
      const s = Math.floor((Date.now() - new Date(timer.started_at)) / 1000)
      setElapsed(s)
      iRef.current = setInterval(() => setElapsed(e => e + 1), 1000)
    } else {
      clearInterval(iRef.current)
      setElapsed(0)
    }
    return () => clearInterval(iRef.current)
  }, [timer])

  const load = async () => {
    try { const { data } = await timerAPI.active(); setTimer(data.timer) } catch {}
  }

  const handleStop = async (newStatus) => {
    if (!timer) return
    setStopping(true)
    try {
      // Stop the timer
      await timerAPI.stop(timer.task_id)
      // Move task to chosen status
      const pid = timer.task?.project_id
      if (pid) {
        await tasksAPI.update(pid, timer.task_id, { status: newStatus })
      }
      setTimer(null)
      setShowStop(false)
      toast.success(`Timer stopped · Task moved to ${newStatus.replace('_',' ')}`)
      window.dispatchEvent(new CustomEvent('timer-stopped', { detail: { taskId: timer.task_id, newStatus } }))
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to stop timer')
    } finally { setStopping(false) }
  }

  const fmt = s => {
    const h = Math.floor(s/3600), m = Math.floor((s%3600)/60), sec = s%60
    return `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`
  }

  if (!timer) return null

  return (
    <>
      <div className="fixed bottom-6 right-6 z-40">
        <div className="bg-slate-900 dark:bg-slate-800 rounded-2xl shadow-2xl shadow-black/30 border border-slate-700 p-4 min-w-60">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-2 h-2 bg-red-500 rounded-full timer-pulse" />
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Recording</span>
          </div>
          <div className="text-3xl font-bold font-mono text-white mb-2 tabular-nums">{fmt(elapsed)}</div>
          <p className="text-sm font-medium text-slate-300 truncate mb-0.5">{timer.task?.title}</p>
          <Link to={`/projects/${timer.task?.project_id}`}
            className="text-xs text-indigo-400 hover:text-indigo-300 truncate block mb-3">
            {timer.task?.project?.name}
          </Link>
          <button onClick={() => setShowStop(true)} disabled={stopping}
            className="w-full flex items-center justify-center gap-2 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-sm font-semibold transition-colors">
            {stopping
              ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              : <><Square size={13} fill="white" /> Stop Timer</>}
          </button>
        </div>
      </div>

      {/* Stop modal – choose where to move the task */}
      <Modal open={showStop} onClose={() => setShowStop(false)} title="Stop Timer — Where to move task?" size="sm">
        <div className="space-y-3">
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
            Choose the next status for <strong className="text-slate-800 dark:text-slate-200">"{timer.task?.title}"</strong>
          </p>
          {MOVE_OPTIONS.map(opt => (
            <button key={opt.status} onClick={() => handleStop(opt.status)} disabled={stopping}
              className={`w-full flex items-center justify-between px-4 py-3.5 rounded-xl font-semibold text-sm transition-all ${opt.color} disabled:opacity-50`}>
              {opt.label}
              <ChevronRight size={16} />
            </button>
          ))}
        </div>
      </Modal>
    </>
  )
}