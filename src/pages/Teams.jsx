import { useEffect, useState } from 'react'
import { Users, Plus, UserPlus, Trash2, Crown } from 'lucide-react'
import { teamsAPI } from '../api/services'
import Modal from '../components/common/Modal'
import Badge from '../components/common/Badge'
import Avatar from '../components/common/Avatar'
import EmptyState from '../components/common/EmptyState'
import { PageLoader } from '../components/common/Spinner'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

export default function Teams() {
  const { user }              = useAuth()
  const [teams, setTeams]     = useState([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [showInvite, setShowInvite] = useState(false)
  const [activeTeam, setActiveTeam] = useState(null)
  const [saving, setSaving]   = useState(false)
  const [createForm, setCreateForm] = useState({ name:'', description:'' })
  const [inviteForm, setInviteForm] = useState({ email:'', role:'member' })
  const [createErrors, setCreateErrors] = useState({})
  const [inviteError, setInviteError]   = useState('')

  useEffect(() => { load() }, [])

  const load = async () => {
    try {
      const { data } = await teamsAPI.list()
      setTeams(data.teams || [])
    } catch { toast.error('Failed to load teams') }
    finally { setLoading(false) }
  }

  const handleCreate = async e => {
    e.preventDefault()
    setCreateErrors({})
    setSaving(true)
    try {
      const { data } = await teamsAPI.create(createForm)
      setTeams(prev => [data.team, ...prev])
      setShowCreate(false)
      setCreateForm({ name:'', description:'' })
      toast.success('Team created!')
    } catch (err) {
      const d = err.response?.data
      if (d?.errors) setCreateErrors(d.errors)
      else toast.error(d?.message || 'Failed to create team')
    } finally { setSaving(false) }
  }

  const handleInvite = async e => {
    e.preventDefault()
    setInviteError('')
    setSaving(true)
    try {
      await teamsAPI.addMember(activeTeam.id, inviteForm)
      toast.success('Member added!')
      setShowInvite(false)
      setInviteForm({ email:'', role:'member' })
      load()
    } catch (err) {
      setInviteError(err.response?.data?.message || 'Failed to add member')
    } finally { setSaving(false) }
  }

  const handleRemoveMember = async (teamId, memberId, memberName) => {
    if (!window.confirm(`Remove ${memberName} from this team?`)) return
    try {
      await teamsAPI.removeMember(teamId, memberId)
      toast.success('Member removed')
      load()
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to remove member') }
  }

  const handleDeleteTeam = async teamId => {
    if (!window.confirm('Delete this team? All associated projects may be affected.')) return
    try {
      await teamsAPI.remove(teamId)
      toast.success('Team deleted')
      load()
    } catch { toast.error('Failed to delete team') }
  }

  if (loading) return <PageLoader />

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div className="page-header mb-0">
          <h1 className="page-title">Teams</h1>
          <p className="page-subtitle">{teams.length} team{teams.length !== 1 ? 's' : ''}</p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn-primary">
          <Plus size={16} /> New Team
        </button>
      </div>

      {teams.length === 0 ? (
        <EmptyState icon={Users} title="No teams yet"
          description="Create a team to start collaborating with your colleagues."
          action={<button onClick={() => setShowCreate(true)} className="btn-primary"><Plus size={16} /> Create Team</button>} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {teams.map(team => (
            <div key={team.id} className="card flex flex-col">
              {/* Header */}
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/30 rounded-xl flex items-center justify-center">
                    <Users size={18} className="text-primary-600 dark:text-primary-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900 dark:text-white">{team.name}</h3>
                    <p className="text-xs text-gray-500">{team.members?.length ?? 0} members · {team.projects_count ?? 0} projects</p>
                  </div>
                </div>
                {team.owner_id === user?.id && (
                  <button onClick={() => handleDeleteTeam(team.id)}
                    className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors">
                    <Trash2 size={14} />
                  </button>
                )}
              </div>

              {team.description && (
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4 line-clamp-2">{team.description}</p>
              )}

              {/* Member list */}
              <div className="space-y-2 flex-1 mb-4">
                {(team.members || []).map(m => (
                  <div key={m.id} className="flex items-center justify-between gap-2 py-1.5 px-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50">
                    <div className="flex items-center gap-2 min-w-0">
                      <Avatar name={m.name} src={m.avatar_url} size="xs" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">{m.name}</p>
                        <p className="text-xs text-gray-400 truncate">{m.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {m.id === team.owner_id && <Crown size={12} className="text-yellow-500" />}
                      <Badge label={m.pivot?.role} variant={m.pivot?.role} />
                      {team.owner_id === user?.id && m.id !== user?.id && (
                        <button onClick={() => handleRemoveMember(team.id, m.id, m.name)}
                          className="ml-1 text-gray-300 hover:text-red-500 transition-colors">
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Invite button */}
              {team.owner_id === user?.id && (
                <button onClick={() => { setActiveTeam(team); setShowInvite(true) }}
                  className="w-full flex items-center justify-center gap-2 py-2 text-sm text-primary-600 dark:text-primary-400 border border-dashed border-primary-200 dark:border-primary-800 hover:bg-primary-50 dark:hover:bg-primary-900/10 rounded-xl transition-colors">
                  <UserPlus size={14} /> Invite Member
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Create Team Modal */}
      <Modal open={showCreate} onClose={() => { setShowCreate(false); setCreateErrors({}) }} title="Create New Team">
        <form onSubmit={handleCreate} className="space-y-4">
          <div>
            <label className="label">Team Name *</label>
            <input required value={createForm.name} onChange={e => setCreateForm(f => ({ ...f, name: e.target.value }))}
              className="input" placeholder="e.g. Engineering Team" autoFocus />
            {createErrors.name && <p className="text-xs text-red-500 mt-1">{createErrors.name[0]}</p>}
          </div>
          <div>
            <label className="label">Description</label>
            <textarea rows={3} value={createForm.description} onChange={e => setCreateForm(f => ({ ...f, description: e.target.value }))}
              className="input resize-none" placeholder="What does this team work on?" />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Create Team'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Invite Modal */}
      <Modal open={showInvite} onClose={() => { setShowInvite(false); setInviteError('') }} title={`Invite to ${activeTeam?.name}`}>
        <form onSubmit={handleInvite} className="space-y-4">
          {inviteError && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-sm text-red-600 dark:text-red-400">
              {inviteError}
            </div>
          )}
          <div>
            <label className="label">Email Address *</label>
            <input required type="email" value={inviteForm.email} onChange={e => setInviteForm(f => ({ ...f, email: e.target.value }))}
              className="input" placeholder="colleague@example.com" autoFocus />
            <p className="text-xs text-gray-400 mt-1">The user must already have a SmartPM account.</p>
          </div>
          <div>
            <label className="label">Role</label>
            <select value={inviteForm.role} onChange={e => setInviteForm(f => ({ ...f, role: e.target.value }))} className="input">
              <option value="member">Member</option>
              <option value="manager">Manager</option>
            </select>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => setShowInvite(false)} className="btn-secondary">Cancel</button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : 'Add Member'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
