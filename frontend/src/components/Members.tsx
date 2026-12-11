
import { useEffect, useState } from 'react'
import { UserPlus, Trash2, Users, RefreshCw, ShieldCheck } from 'lucide-react'
import api from '../services/api'

type Member = {
  userId: string
  role: string
  user: { id: string; name: string; email: string }
}

type Props = {
  workspaceId: string
  role: string
}

export default function Members({ workspaceId, role }: Props) {
  const [members, setMembers] = useState<Member[]>([])
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState('')
  const canManage = ['OWNER', 'ADMIN'].includes(role)

  async function loadMembers() {
    if (!workspaceId) {
      setError('Workspace select nahi hai.')
      return
    }
    try {
      setLoading(true)
      const res = await api.get(`/workspaces/${workspaceId}/members`)
      setMembers(res.data.members || [])
      setError('')
    } catch (err: any) {
      setError(err.response?.data?.message || 'Members load nahi ho paye.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadMembers()
  }, [workspaceId])

  async function addMember() {
    if (!email.trim()) return setError('Email enter karo.')
    try {
      setBusy('add')
      setError('')
      await api.post(`/workspaces/${workspaceId}/members`, { email: email.trim() })
      setEmail('')
      setMessage('Member successfully added.')
      await loadMembers()
    } catch (err: any) {
      setError(err.response?.data?.message || 'Member add nahi hua.')
    } finally {
      setBusy('')
    }
  }

  async function changeRole(userId: string, newRole: string) {
    try {
      setBusy(userId)
      setError('')
      await api.patch(`/workspaces/${workspaceId}/members/${userId}`, { role: newRole })
      setMessage('Member role updated.')
      await loadMembers()
    } catch (err: any) {
      setError(err.response?.data?.message || 'Role update nahi hua.')
    } finally {
      setBusy('')
    }
  }

  async function removeMember(userId: string) {
    if (!confirm('Remove this member from workspace?')) return
    try {
      setBusy(userId)
      setError('')
      await api.delete(`/workspaces/${workspaceId}/members/${userId}`)
      setMessage('Member removed successfully.')
      await loadMembers()
    } catch (err: any) {
      setError(err.response?.data?.message || 'Member remove nahi hua.')
    } finally {
      setBusy('')
    }
  }

  const card = 'rounded-xl border border-slate-700 bg-slate-800'
  const input = 'min-w-0 flex-1 rounded-lg border border-slate-600 bg-slate-900 px-4 py-2 text-white outline-none focus:border-blue-500'

  return (
    <div className="min-h-screen space-y-6 bg-slate-950 text-white">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">Workspace Members</h2>
          <p className="text-sm text-slate-400">Manage team and permissions</p>
        </div>
        <button onClick={loadMembers} disabled={loading}
          className="rounded-lg border border-slate-700 bg-slate-800 p-3 text-blue-400">
          <RefreshCw size={18}/>
        </button>
      </div>

      <div className={`${card} flex items-center gap-3 p-4`}>
        <ShieldCheck className="text-blue-400"/>
        <div>
          <p className="font-semibold">{role}</p>
          <p className="text-xs text-slate-400">
            {role === 'OWNER' ? 'Full workspace control' :
              role === 'ADMIN' ? 'Manage members and team roles' :
              'View workspace members'}
          </p>
        </div>
      </div>

      {canManage && (
        <div className={`${card} flex flex-wrap gap-2 p-4`}>
          <input value={email} onChange={e => setEmail(e.target.value)}
            placeholder="Registered user's email" className={input}/>
          <button onClick={addMember} disabled={busy === 'add'}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 font-semibold disabled:opacity-50">
            <UserPlus size={18}/> {busy === 'add' ? 'Adding...' : 'Add'}
          </button>
        </div>
      )}

      {error && <p className="rounded-lg bg-red-500/10 p-3 text-sm text-red-400">{error}</p>}
      {message && <p className="rounded-lg bg-green-500/10 p-3 text-sm text-green-400">{message}</p>}

      <div className={`${card} overflow-hidden`}>
        <div className="flex items-center gap-2 border-b border-slate-700 p-4 font-semibold">
          <Users className="text-blue-400"/> Team Members ({members.length})
        </div>

        {loading ? <p className="p-5 text-slate-400">Loading members...</p> :
          members.map(member => (
            <div key={member.userId}
              className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/60 p-4 last:border-0">
              <div>
                <p className="font-semibold">{member.user.name}</p>
                <p className="text-sm text-slate-400">{member.user.email}</p>
              </div>

              <div className="flex items-center gap-2">
                {canManage && member.role !== 'OWNER' &&
                  (role === 'OWNER' || member.role !== 'ADMIN') ? (
                  <select disabled={busy === member.userId}
                    value={member.role}
                    onChange={e => changeRole(member.userId, e.target.value)}
                    className="rounded-lg border border-slate-600 bg-slate-900 p-2 text-white">
                    <option value="MEMBER">Member</option>
                    <option value="VIEWER">Viewer</option>
                    {role === 'OWNER' && <option value="ADMIN">Admin</option>}
                  </select>
                ) : (
                  <span className="rounded-lg bg-slate-700 px-3 py-2 text-sm">
                    {member.role}
                  </span>
                )}

                {canManage && member.role !== 'OWNER' &&
                  (role === 'OWNER' || member.role !== 'ADMIN') && (
                  <button disabled={busy === member.userId}
                    onClick={() => removeMember(member.userId)}
                    className="rounded-lg bg-red-500/10 p-2 text-red-400 disabled:opacity-50"
                    title="Remove member">
                    <Trash2 size={18}/>
                  </button>
                )}
              </div>
            </div>
          ))}

        {!loading && members.length === 0 &&
          <p className="p-5 text-sm text-slate-400">No workspace members found.</p>}
      </div>
    </div>
  )
}
