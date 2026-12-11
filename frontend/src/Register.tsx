
import { useState } from 'react'
import {
  UserPlus, Mail, Lock, User, ShieldCheck, KeyRound
} from 'lucide-react'
import api from './services/api'

type UserData = {
  id: string
  name: string
  email: string
}

type Props = {
  onRegister: (
    user: UserData,
    workspaceId: string,
    role: string,
  ) => void
  onLogin: () => void
}

export default function Register({ onRegister, onLogin }: Props) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'CREATE' | 'JOIN'>('CREATE')
  const [inviteCode, setInviteCode] = useState('')
  const [role, setRole] = useState<'MEMBER' | 'VIEWER'>('MEMBER')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault()
    setError('')

    if (password.length < 8) {
      setError('Password must contain at least 8 characters')
      return
    }

    if (mode === 'JOIN' && !inviteCode.trim()) {
      setError('Please enter workspace invite code')
      return
    }

    setLoading(true)

    try {
      const { data } = await api.post('/auth/register', {
        name,
        email,
        password,
        ...(mode === 'JOIN'
          ? { inviteCode: inviteCode.trim(), role }
          : {}),
      })

      onRegister(data.user, data.workspaceId, data.role)
    } catch (err: any) {
      setError(err.response?.data?.message || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'mt-2 w-full rounded-xl border border-slate-600 bg-slate-700/70 py-3 pl-11 pr-4 text-white outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 placeholder:text-slate-400'

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-[#111c35] to-blue-950 p-5">
      <form onSubmit={handleRegister}
        className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-800/95 p-8 text-white shadow-2xl shadow-blue-950/40">

        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 shadow-lg">
          <UserPlus size={30} />
        </div>

        <h1 className="text-center text-3xl font-bold">Create Account</h1>
        <p className="mb-6 mt-2 text-center text-slate-400">
          Join TaskFlow and manage your projects
        </p>

        <div className="mb-5 grid grid-cols-2 gap-2">
          {(['CREATE', 'JOIN'] as const).map(item => (
            <button key={item} type="button"
              onClick={() => { setMode(item); setError('') }}
              className={`rounded-xl p-3 text-sm font-semibold ${
                mode === item
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-700 text-slate-300'
              }`}>
              {item === 'CREATE' ? 'Create Workspace' : 'Join Workspace'}
            </button>
          ))}
        </div>

        <label className="text-sm font-medium">Full Name</label>
        <div className="relative">
          <User className="absolute left-3 top-5 text-slate-400" size={19} />
          <input required value={name}
            onChange={e => setName(e.target.value)}
            placeholder="Enter your full name" className={inputClass} />
        </div>

        <label className="mt-5 block text-sm font-medium">Email Address</label>
        <div className="relative">
          <Mail className="absolute left-3 top-5 text-slate-400" size={19} />
          <input type="email" required value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="you@example.com" className={inputClass} />
        </div>

        <label className="mt-5 block text-sm font-medium">Password</label>
        <div className="relative">
          <Lock className="absolute left-3 top-5 text-slate-400" size={19} />
          <input type="password" required minLength={8}
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Minimum 8 characters" className={inputClass} />
        </div>

        {mode === 'JOIN' && <>
          <label className="mt-5 block text-sm font-medium">
            Workspace Invite Code
          </label>
          <div className="relative">
            <KeyRound className="absolute left-3 top-5 text-slate-400" size={19} />
            <input required value={inviteCode}
              onChange={e => setInviteCode(e.target.value)}
              placeholder="Enter invite code" className={inputClass} />
          </div>

          <label className="mt-5 block text-sm font-medium">
            Select Your Role
          </label>
          <div className="relative">
            <ShieldCheck className="absolute left-3 top-5 text-slate-400" size={19} />
            <select value={role}
              onChange={e => setRole(e.target.value as 'MEMBER' | 'VIEWER')}
              className={inputClass}>
              <option value="MEMBER">Member</option>
              <option value="VIEWER">Viewer</option>
            </select>
          </div>
          <p className="mt-2 text-xs text-slate-400">
            Member: Manage tasks. Viewer: View-only access.
          </p>
        </>}

        {mode === 'CREATE' && (
          <p className="mt-4 rounded-lg bg-blue-500/10 p-3 text-sm text-blue-300">
            You will automatically become the OWNER of your new workspace.
          </p>
        )}

        {error && (
          <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
            {error}
          </p>
        )}

        <button type="submit" disabled={loading}
          className="mt-6 w-full rounded-xl bg-blue-600 p-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50">
          {loading ? 'Creating Account...' :
            mode === 'JOIN' ? 'Join Workspace' : 'Create Account'}
        </button>

        <p className="mt-6 text-center text-sm text-slate-400">
          Already have an account?{' '}
          <button type="button" onClick={onLogin}
            className="font-semibold text-blue-400 hover:text-blue-300 hover:underline">
            Login
          </button>
        </p>
      </form>
    </main>
  )
}
