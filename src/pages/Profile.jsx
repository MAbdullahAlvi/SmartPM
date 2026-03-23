import { useState } from 'react'
import { useAuth } from '../context/AuthContext'
import { authAPI } from '../api/services'
import { User, Lock, Save, Shield } from 'lucide-react'
import Badge from '../components/common/Badge'
import Avatar from '../components/common/Avatar'
import toast from 'react-hot-toast'

export default function Profile() {
  const { user, updateUser }   = useAuth()
  const [profileForm, setProfileForm] = useState({ name: user?.name || '', job_title: user?.job_title || '', bio: user?.bio || '' })
  const [pwForm, setPwForm]    = useState({ current_password:'', password:'', password_confirmation:'' })
  const [savingP, setSavingP]  = useState(false)
  const [savingPw, setSavingPw] = useState(false)
  const [pwErrors, setPwErrors] = useState({})
  const [pErrors, setPErrors]  = useState({})

  const setP  = k => e => setProfileForm(f => ({ ...f, [k]: e.target.value }))
  const setPw = k => e => setPwForm(f => ({ ...f, [k]: e.target.value }))

  const handleProfile = async e => {
    e.preventDefault()
    setPErrors({})
    setSavingP(true)
    try {
      const fd = new FormData()
      Object.entries(profileForm).forEach(([k, v]) => { if (v) fd.append(k, v) })
      const { data } = await authAPI.updateProfile(fd)
      updateUser(data.user)
      toast.success('Profile updated!')
    } catch (err) {
      const d = err.response?.data
      if (d?.errors) setPErrors(d.errors)
      else toast.error(d?.message || 'Failed to update profile')
    } finally { setSavingP(false) }
  }

  const handlePassword = async e => {
    e.preventDefault()
    setPwErrors({})
    if (pwForm.password !== pwForm.password_confirmation) {
      setPwErrors({ password_confirmation: ['Passwords do not match'] })
      return
    }
    setSavingPw(true)
    try {
      await authAPI.changePassword(pwForm)
      toast.success('Password changed!')
      setPwForm({ current_password:'', password:'', password_confirmation:'' })
    } catch (err) {
      const d = err.response?.data
      if (d?.errors) setPwErrors(d.errors)
      else toast.error(d?.message || 'Failed to change password')
    } finally { setSavingPw(false) }
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      <div className="page-header">
        <h1 className="page-title">Profile</h1>
        <p className="page-subtitle">Manage your account information and security</p>
      </div>

      {/* Overview card */}
      <div className="card flex items-center gap-5">
        <Avatar name={user?.name} src={user?.avatar_url} size="xl" />
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">{user?.name}</h2>
          <p className="text-gray-500 text-sm">{user?.email}</p>
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <Badge label={user?.role} variant={user?.role} />
            {user?.job_title && <span className="text-sm text-gray-500">{user.job_title}</span>}
          </div>
        </div>
      </div>

      {/* Edit profile */}
      <div className="card">
        <div className="flex items-center gap-2 mb-5">
          <div className="p-2 bg-primary-50 dark:bg-primary-900/30 rounded-lg">
            <User size={16} className="text-primary-600" />
          </div>
          <h3 className="font-semibold text-gray-900 dark:text-white">Edit Profile</h3>
        </div>
        <form onSubmit={handleProfile} className="space-y-4">
          <div>
            <label className="label">Full Name</label>
            <input value={profileForm.name} onChange={setP('name')} className="input" placeholder="Your full name" />
            {pErrors.name && <p className="text-xs text-red-500 mt-1">{pErrors.name[0]}</p>}
          </div>
          <div>
            <label className="label">Job Title</label>
            <input value={profileForm.job_title} onChange={setP('job_title')} className="input" placeholder="e.g. Senior Frontend Developer" />
          </div>
          <div>
            <label className="label">Bio</label>
            <textarea rows={3} value={profileForm.bio} onChange={setP('bio')} className="input resize-none" placeholder="A short bio about yourself…" />
          </div>
          <div className="flex justify-end">
            <button type="submit" disabled={savingP} className="btn-primary">
              {savingP
                ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                : <><Save size={14} /> Save Changes</>}
            </button>
          </div>
        </form>
      </div>

      {/* Change password */}
      <div className="card">
        <div className="flex items-center gap-2 mb-5">
          <div className="p-2 bg-orange-50 dark:bg-orange-900/30 rounded-lg">
            <Lock size={16} className="text-orange-600" />
          </div>
          <h3 className="font-semibold text-gray-900 dark:text-white">Change Password</h3>
        </div>
        <form onSubmit={handlePassword} className="space-y-4">
          {[
            { key:'current_password',      label:'Current Password',  placeholder:'Your current password' },
            { key:'password',              label:'New Password',       placeholder:'Min 8 characters' },
            { key:'password_confirmation', label:'Confirm New Password', placeholder:'Repeat new password' },
          ].map(({ key, label, placeholder }) => (
            <div key={key}>
              <label className="label">{label}</label>
              <input type="password" required value={pwForm[key]} onChange={setPw(key)} className="input" placeholder={placeholder} />
              {pwErrors[key] && <p className="text-xs text-red-500 mt-1">{pwErrors[key][0]}</p>}
            </div>
          ))}
          <div className="flex justify-end">
            <button type="submit" disabled={savingPw} className="btn-primary">
              {savingPw
                ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                : <><Lock size={14} /> Update Password</>}
            </button>
          </div>
        </form>
      </div>

      {/* Account info */}
      <div className="card">
        <div className="flex items-center gap-2 mb-5">
          <div className="p-2 bg-green-50 dark:bg-green-900/30 rounded-lg">
            <Shield size={16} className="text-green-600" />
          </div>
          <h3 className="font-semibold text-gray-900 dark:text-white">Account Information</h3>
        </div>
        <dl className="space-y-3">
          {[
            { label: 'Email',        value: user?.email },
            { label: 'Role',         value: <Badge label={user?.role} variant={user?.role} /> },
            { label: 'User ID',      value: `#${user?.id}` },
            { label: 'Member since', value: user?.created_at ? new Date(user.created_at).toLocaleDateString('en-US', { year:'numeric', month:'long', day:'numeric' }) : '—' },
          ].map(({ label, value }) => (
            <div key={label} className="flex items-center justify-between py-2 border-b border-gray-50 dark:border-gray-700 last:border-0">
              <dt className="text-sm text-gray-500">{label}</dt>
              <dd className="text-sm font-medium text-gray-900 dark:text-white">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  )
}
