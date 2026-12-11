
import { useState } from 'react'
import { Mail, Lock, LogIn } from 'lucide-react'
import api from './services/api'

type Props = {
  onLogin: (user: {
    id: string
    name: string
    email: string
  }) => void | Promise<void>
  onRegister: () => void
}

export default function Login({ onLogin, onRegister }: Props) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const { data } = await api.post('/auth/login', {
        email: email.trim(),
        password,
      })

      onLogin(data.user)
    } catch (err: any) {
      setError(err.response?.data?.message || 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  const inputClass =
    'mt-2 w-full rounded-xl border border-slate-700 bg-slate-800 py-3 pl-11 pr-4 text-white outline-none transition focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 placeholder:text-slate-500'

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-950 via-[#111c35] to-blue-950 p-5">
      <form onSubmit={handleLogin}
        className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-800/95 p-8 text-white shadow-2xl shadow-blue-950/40">

        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-blue-600 shadow-lg">
          <LogIn size={30} />
        </div>

        <h1 className="text-center text-3xl font-bold">Welcome Back</h1>
        <p className="mb-8 mt-2 text-center text-slate-400">
          Login to your TaskFlow workspace
        </p>

        <label className="text-sm font-medium">Email Address</label>
        <div className="relative">
          <Mail className="absolute left-3 top-5 text-slate-400" size={19} />
          <input type="email" required value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="you@example.com" className={inputClass} />
        </div>

        <label className="mt-5 block text-sm font-medium">Password</label>
        <div className="relative">
          <Lock className="absolute left-3 top-5 text-slate-400" size={19} />
          <input type="password" required value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Enter your password" className={inputClass} />
        </div>

        {error && (
          <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
            {error}
          </p>
        )}

        <button type="submit" disabled={loading}
          className="mt-6 w-full rounded-xl bg-blue-600 p-3 font-semibold text-white shadow-lg transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
          {loading ? 'Logging in...' : 'Login'}
        </button>

        <p className="mt-6 text-center text-sm text-slate-400">
          Don't have an account?{' '}
          <button type="button" onClick={onRegister}
            className="font-semibold text-blue-400 hover:text-blue-300 hover:underline">
            Create Account
          </button>
        </p>
      </form>
    </main>
  )
}
