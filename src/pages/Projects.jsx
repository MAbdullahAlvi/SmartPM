import { useEffect, useState } from 'react'
import { Plus, FolderKanban, Search } from 'lucide-react'
import { projectsAPI, teamsAPI } from '../api/services'
import ProjectCard from '../components/projects/ProjectCard'
import Modal from '../components/common/Modal'
import EmptyState from '../components/common/EmptyState'
import { PageLoader } from '../components/common/Spinner'
import toast from 'react-hot-toast'

const STATUS_TABS = [
  { key: 'all',       label: 'All'       },
  { key: 'active',    label: 'Active'    },
  { key: 'completed', label: 'Completed' },
  { key: 'on_hold',   label: 'On Hold'   },
]

const COLORS = ['#6366f1','#10b981','#f59e0b','#ef4444','#3b82f6','#8b5cf6','#ec4899','#14b8a6']

const emptyForm = { name:'', description:'', team_id:'', color:'#6366f1', start_date:'', deadline:'' }

export default function Projects() {
  const [projects, setProjects]   = useState([])
  const [teams, setTeams]         = useState([])
  const [loading, setLoading]     = useState(true)
  const [search, setSearch]       = useState('')
  const [status, setStatus]       = useState('all')
  const [showModal, setShowModal] = useState(false)
  const [saving, setSaving]       = useState(false)
  const [form, setForm]           = useState(emptyForm)
  const [errors, setErrors]       = useState({})

  useEffect(() => {
    Promise.all([projectsAPI.list(), teamsAPI.list()])
      .then(([p, t]) => {
        setProjects(p.data.projects || [])
        setTeams(t.data.teams || [])
      })
      .catch(() => toast.error('Failed to load projects'))
      .finally(() => setLoading(false))
  }, [])

  const filtered = projects.filter(p => {
    const matchSearch = p.name.toLowerCase().includes(search.toLowerCase())
    const matchStatus = status === 'all' || p.status === status
    return matchSearch && matchStatus
  })

  const set = k => e => setForm(f => ({ ...f, [k]: e.target.value }))

  const handleCreate = async e => {
    e.preventDefault()
    setErrors({})
    if (!form.team_id) { setErrors({ team_id: ['Please select a team'] }); return }
    setSaving(true)
    try {
      const { data } = await projectsAPI.create(form)
      setProjects(prev => [data.project, ...prev])
      setShowModal(false)
      setForm(emptyForm)
      toast.success('Project created!')
    } catch (err) {
      const d = err.response?.data
      if (d?.errors) setErrors(d.errors)
      else toast.error(d?.message || 'Failed to create project')
    } finally { setSaving(false) }
  }

  if (loading) return <PageLoader />

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="page-header mb-0">
          <h1 className="page-title">Projects</h1>
          <p className="page-subtitle">{projects.length} total project{projects.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary shrink-0">
          <Plus size={16} /> New Project
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            className="input pl-9" placeholder="Search projects…" />
        </div>
        <div className="flex gap-2 flex-wrap">
          {STATUS_TABS.map(t => (
            <button key={t.key} onClick={() => setStatus(t.key)}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                status === t.key
                  ? 'bg-primary-600 text-white shadow-sm'
                  : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title={search ? 'No projects match your search' : 'No projects yet'}
          description={search ? 'Try a different search term.' : 'Create your first project to start managing work with your team.'}
          action={!search && (
            <button onClick={() => setShowModal(true)} className="btn-primary">
              <Plus size={16} /> Create Project
            </button>
          )}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(p => <ProjectCard key={p.id} project={p} />)}
        </div>
      )}

      {/* Create Modal */}
      <Modal open={showModal} onClose={() => { setShowModal(false); setErrors({}) }} title="Create New Project">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="label">Project Name *</label>
            <input required value={form.name} onChange={set('name')}
              className="input" placeholder="e.g. Website Redesign" />
            {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name[0]}</p>}
          </div>

          <div>
            <label className="label">Description</label>
            <textarea rows={3} value={form.description} onChange={set('description')}
              className="input resize-none" placeholder="What is this project about?" />
          </div>

          <div>
            <label className="label">Team *</label>
            <select required value={form.team_id} onChange={set('team_id')} className="input">
              <option value="">— Select a team —</option>
              {teams.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            {errors.team_id && <p className="text-xs text-red-500 mt-1">{errors.team_id[0]}</p>}
            {teams.length === 0 && (
              <p className="text-xs text-amber-600 mt-1">⚠ You must create a team first before creating a project.</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Start Date</label>
              <input type="date" value={form.start_date} onChange={set('start_date')} className="input" />
            </div>
            <div>
              <label className="label">Deadline</label>
              <input type="date" value={form.deadline} onChange={set('deadline')} className="input" />
            </div>
          </div>

          <div>
            <label className="label">Project Color</label>
            <div className="flex items-center gap-2 flex-wrap">
              {COLORS.map(c => (
                <button key={c} type="button" onClick={() => setForm(f => ({ ...f, color: c }))}
                  className={`w-7 h-7 rounded-full transition-all ${form.color === c ? 'ring-2 ring-offset-2 ring-gray-400 scale-110' : 'hover:scale-105'}`}
                  style={{ backgroundColor: c }} />
              ))}
              <input type="color" value={form.color} onChange={set('color')}
                className="w-7 h-7 rounded-full border-0 cursor-pointer p-0 overflow-hidden" title="Custom color" />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => { setShowModal(false); setErrors({}) }} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
