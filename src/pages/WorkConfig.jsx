import { useEffect, useState } from 'react'
import { timerAPI } from '../api/services'
import { PageLoader } from '../components/common/Spinner'
import { Clock, Save, Info, CheckCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import clsx from 'clsx'

const DAYS = [
  { v: 1, l: 'Mon' },{ v: 2, l: 'Tue' },{ v: 3, l: 'Wed' },
  { v: 4, l: 'Thu' },{ v: 5, l: 'Fri' },{ v: 6, l: 'Sat' },{ v: 7, l: 'Sun' },
]

const TIMEZONES = [
  // Pakistan
  'Asia/Karachi',
  // South Asia
  'Asia/Kolkata','Asia/Dhaka','Asia/Colombo','Asia/Kathmandu',
  // Middle East
  'Asia/Dubai','Asia/Riyadh','Asia/Kuwait','Asia/Baghdad',
  // East Asia
  'Asia/Singapore','Asia/Tokyo','Asia/Seoul','Asia/Shanghai','Asia/Hong_Kong',
  // Europe
  'UTC','Europe/London','Europe/Paris','Europe/Berlin','Europe/Istanbul',
  // Americas
  'America/New_York','America/Chicago','America/Los_Angeles','America/Toronto',
  // Pacific
  'Australia/Sydney','Pacific/Auckland',
]

const DEFAULT = { work_start:'09:00', work_end:'17:00', work_days:[1,2,3,4,5], daily_hours_target:8, timezone:'Asia/Karachi', auto_stop_tasks:true, auto_start_timer:true }

export default function WorkConfig() {
  const [config, setConfig]   = useState(DEFAULT)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving]   = useState(false)
  const [saved, setSaved]     = useState(false)
  const [errors, setErrors]   = useState({})

  useEffect(() => {
    timerAPI.getConfig()
      .then(({ data }) => setConfig({ ...DEFAULT, ...data.config }))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const toggleDay = v => {
    const days = Array.isArray(config.work_days) ? config.work_days : [1,2,3,4,5]
    setConfig(c => ({ ...c, work_days: days.includes(v) ? days.filter(d => d !== v) : [...days, v].sort() }))
  }

  const set = k => e => setConfig(c => ({ ...c, [k]: e.target.value }))

  const handleSave = async e => {
    e.preventDefault()
    setErrors({})
    setSaving(true)
    const payload = {
      work_start:          (config.work_start || '09:00').substring(0, 5),
      work_end:            (config.work_end   || '17:00').substring(0, 5),
      work_days:           Array.isArray(config.work_days) ? config.work_days : [1,2,3,4,5],
      daily_hours_target:  parseInt(config.daily_hours_target) || 8,
      timezone:            config.timezone || 'UTC',
      auto_stop_tasks:     Boolean(config.auto_stop_tasks),
      auto_start_timer:    Boolean(config.auto_start_timer),
    }
    try {
      const { data } = await timerAPI.saveConfig(payload)
      setConfig({ ...DEFAULT, ...data.config })
      setSaved(true); setTimeout(() => setSaved(false), 3000)
      toast.success('Work hours saved!')
    } catch (err) {
      const d = err.response?.data
      if (d?.errors) setErrors(d.errors)
      toast.error(d?.message || 'Failed to save. Check your inputs.')
    } finally { setSaving(false) }
  }

  const workDays = Array.isArray(config.work_days) ? config.work_days : [1,2,3,4,5]
  const totalWeeklyHours = workDays.length * (parseInt(config.daily_hours_target) || 8)

  if (loading) return <PageLoader />

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="page-header">
        <h1 className="page-title flex items-center gap-3">
          <div className="p-2 bg-indigo-100 dark:bg-indigo-900/30 rounded-xl">
            <Clock size={22} className="text-indigo-600 dark:text-indigo-400" />
          </div>
          Work Hours Configuration
        </h1>
        <p className="page-subtitle mt-2">Configure your working schedule. Timers will only run during these hours.</p>
      </div>

      {/* Info banner */}
      <div className="flex gap-3 p-4 bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-100 dark:border-indigo-800 rounded-2xl">
        <Info size={16} className="text-indigo-500 shrink-0 mt-0.5" />
        <div className="text-sm text-indigo-700 dark:text-indigo-300 space-y-1">
          <p className="font-semibold">How timers work</p>
          <ul className="text-xs space-y-0.5 text-indigo-600 dark:text-indigo-400 list-disc list-inside">
            <li>Timers only start within your configured working hours</li>
            <li>Running timers stop automatically when work hours end</li>
            <li>In-progress tasks reset to Todo at end of work day</li>
            <li>All time is saved in your Timesheet</li>
          </ul>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-4">
        {/* Working hours */}
        <div className="card space-y-4">
          <div className="flex items-center gap-3 pb-2 border-b border-slate-100 dark:border-slate-700">
            <span className="w-7 h-7 bg-indigo-600 text-white rounded-lg flex items-center justify-center text-xs font-bold shrink-0">1</span>
            <h3 className="font-semibold text-slate-900 dark:text-white">Daily Working Hours</h3>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Start Time</label>
              <input type="time" value={(config.work_start||'09:00').substring(0,5)} onChange={set('work_start')}
                className="input font-mono text-lg text-center" required />
              {errors.work_start && <p className="text-xs text-red-500 mt-1">{errors.work_start[0]}</p>}
            </div>
            <div>
              <label className="label">End Time</label>
              <input type="time" value={(config.work_end||'17:00').substring(0,5)} onChange={set('work_end')}
                className="input font-mono text-lg text-center" required />
              {errors.work_end && <p className="text-xs text-red-500 mt-1">{errors.work_end[0]}</p>}
            </div>
          </div>
          <div>
            <label className="label">Daily Hours Target: <span className="text-indigo-600 font-bold">{config.daily_hours_target}h</span></label>
            <input type="range" min="1" max="16" step="1"
              value={parseInt(config.daily_hours_target)||8}
              onChange={e => setConfig(c => ({ ...c, daily_hours_target: parseInt(e.target.value) }))}
              className="w-full h-2 rounded-full appearance-none cursor-pointer accent-indigo-600 bg-slate-200 dark:bg-slate-700" />
            <div className="flex justify-between text-xs text-slate-400 mt-1">
              <span>1h</span><span>8h</span><span>16h</span>
            </div>
          </div>
        </div>

        {/* Working days */}
        <div className="card space-y-4">
          <div className="flex items-center gap-3 pb-2 border-b border-slate-100 dark:border-slate-700">
            <span className="w-7 h-7 bg-indigo-600 text-white rounded-lg flex items-center justify-center text-xs font-bold shrink-0">2</span>
            <h3 className="font-semibold text-slate-900 dark:text-white">Working Days</h3>
          </div>
          <div className="flex gap-2 flex-wrap">
            {DAYS.map(d => (
              <button key={d.v} type="button" onClick={() => toggleDay(d.v)}
                className={clsx(
                  'w-13 h-13 w-12 h-12 rounded-xl font-semibold text-sm transition-all duration-150',
                  workDays.includes(d.v)
                    ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200 dark:shadow-indigo-900/50 scale-105'
                    : 'bg-slate-100 dark:bg-slate-700 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600'
                )}>
                {d.l}
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-500">
            {workDays.length} day{workDays.length !== 1 ? 's' : ''}/week · <strong className="text-slate-700 dark:text-slate-300">{totalWeeklyHours}h</strong> total weekly target
          </p>
          {errors.work_days && <p className="text-xs text-red-500">{errors.work_days[0]}</p>}
        </div>

        {/* Timezone */}
        <div className="card space-y-4">
          <div className="flex items-center gap-3 pb-2 border-b border-slate-100 dark:border-slate-700">
            <span className="w-7 h-7 bg-indigo-600 text-white rounded-lg flex items-center justify-center text-xs font-bold shrink-0">3</span>
            <h3 className="font-semibold text-slate-900 dark:text-white">Timezone</h3>
          </div>
          <select value={config.timezone||'Asia/Karachi'} onChange={set('timezone')} className="input">
            {TIMEZONES.map(tz => <option key={tz} value={tz}>{tz}</option>)}
          </select>
          <p className="text-xs text-slate-500 mt-1.5 flex items-center gap-1.5">
            <span>🕐</span>
            Your current time in <strong>{config.timezone||'Asia/Karachi'}</strong>:{' '}
            <strong className="text-indigo-600 font-mono">
              {new Date().toLocaleTimeString('en-US', { timeZone: config.timezone||'Asia/Karachi', hour:'2-digit', minute:'2-digit', hour12:true })}
            </strong>
            {' '}— make sure this matches your actual local time.
          </p>
        </div>

        {/* Automation */}
        <div className="card space-y-4">
          <div className="flex items-center gap-3 pb-2 border-b border-slate-100 dark:border-slate-700">
            <span className="w-7 h-7 bg-indigo-600 text-white rounded-lg flex items-center justify-center text-xs font-bold shrink-0">4</span>
            <h3 className="font-semibold text-slate-900 dark:text-white">Automation</h3>
          </div>
          {[
            { k:'auto_stop_tasks',  l:'Auto-stop timers at work day end', d:'Timers stop automatically when work hours end' },
            { k:'auto_start_timer', l:'Auto-start timer on In Progress',   d:'Timer starts when task moves to In Progress' },
          ].map(({ k, l, d }) => (
            <div key={k} className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200">{l}</p>
                <p className="text-xs text-slate-500 mt-0.5">{d}</p>
              </div>
              <button type="button" onClick={() => setConfig(c => ({ ...c, [k]: !c[k] }))}
                className={clsx('w-12 h-6 rounded-full transition-colors shrink-0 relative', config[k] ? 'bg-indigo-600' : 'bg-slate-200 dark:bg-slate-700')}>
                <div className={clsx('absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform', config[k] ? 'left-6' : 'left-0.5')} />
              </button>
            </div>
          ))}
        </div>

        {/* Summary */}
        <div className="card bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-indigo-900/20 dark:to-blue-900/20 border-indigo-100 dark:border-indigo-800">
          <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 mb-1.5">📋 Schedule Summary</p>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            <strong>{(config.work_start||'09:00').substring(0,5)}</strong> – <strong>{(config.work_end||'17:00').substring(0,5)}</strong>
            &ensp;·&ensp;<strong>{config.daily_hours_target}h</strong>/day
            &ensp;·&ensp;{workDays.map(v => DAYS.find(d => d.v === v)?.l).join(', ')}
            &ensp;·&ensp;{config.timezone}
          </p>
        </div>

        <button type="submit" disabled={saving}
          className={clsx('btn w-full py-3 text-base', saved ? 'bg-emerald-600 hover:bg-emerald-600 text-white' : 'btn-primary')}>
          {saving
            ? <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
            : saved
              ? <><CheckCircle size={18} /> Saved!</>
              : <><Save size={18} /> Save Configuration</>}
        </button>
      </form>
    </div>
  )
}
