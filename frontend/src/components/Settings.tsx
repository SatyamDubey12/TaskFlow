
import { useState } from 'react'
import {
  User, Building2, Bell, Palette, ShieldCheck, Info,
  Moon, Sun, Check, Mail, Briefcase
} from 'lucide-react'

type Props = {
  user: { name: string; email: string }
  workspaceId: string
  role: string
  dark: boolean
  onToggleTheme: () => void
}

export default function Settings({
  user, workspaceId, role, dark, onToggleTheme
}: Props) {
  const [active, setActive] = useState('Profile')
  const [notifications, setNotifications] = useState({
    assigned: true,
    comments: true,
    deadlines: true
  })

  const sections = [
    { name: 'Profile', icon: User },
    { name: 'Workspace', icon: Building2 },
    { name: 'Notifications', icon: Bell },
    { name: 'Appearance', icon: Palette },
    { name: 'Security', icon: ShieldCheck },
    { name: 'About', icon: Info }
  ]

  const panel = dark
    ? 'bg-slate-800 border-slate-700 text-white'
    : 'bg-white border-slate-200 text-slate-800'

  const muted = dark ? 'text-slate-400' : 'text-slate-500'

  const toggleNotification = (key: keyof typeof notifications) => {
    setNotifications(p => ({ ...p, [key]: !p[key] }))
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-indigo-500">PREFERENCES</p>
        <h2 className="mt-1 text-3xl font-black">Settings</h2>
        <p className={`mt-2 ${muted}`}>
          Manage your account and workspace preferences.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className={`h-fit rounded-2xl border p-3 ${panel}`}>
          <p className={`px-3 py-2 text-xs font-bold ${muted}`}>
            GENERAL SETTINGS
          </p>
          {sections.map(item => {
            const Icon = item.icon
            return (
              <button
                key={item.name}
                onClick={() => setActive(item.name)}
                className={`mb-1 flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  active === item.name
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20'
                    : 'hover:bg-indigo-500/10'
                }`}
              >
                <Icon size={19}/>
                {item.name}
              </button>
            )
          })}
        </aside>

        <section className={`min-w-0 rounded-2xl border p-5 md:p-7 ${panel}`}>
          {active === 'Profile' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-bold">Profile Information</h3>
                <p className={`mt-1 text-sm ${muted}`}>
                  Your TaskFlow account details.
                </p>
              </div>
              <div className="flex items-center gap-4 rounded-xl bg-indigo-500/10 p-4">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-600 text-xl font-bold text-white">
                  {user.name.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <h4 className="font-bold">{user.name}</h4>
                  <p className={`text-sm ${muted}`}>{role}</p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <InfoField label="Full Name" value={user.name}/>
                <InfoField label="Email Address" value={user.email}/>
                <InfoField label="Account Role" value={role}/>
              </div>
            </div>
          )}

          {active === 'Workspace' && (
            <div className="space-y-5">
              <h3 className="text-xl font-bold">Workspace Details</h3>
              <div className="rounded-xl bg-indigo-500/10 p-5">
                <Building2 className="mb-3 text-indigo-500" size={30}/>
                <p className="font-bold">Current Workspace</p>
                <p className={`mt-2 break-all text-sm ${muted}`}>
                  {workspaceId || 'No workspace selected'}
                </p>
              </div>
              <InfoField label="Your Role" value={role}/>
              <p className={`text-sm ${muted}`}>
                Workspace management depends on your assigned permissions.
              </p>
            </div>
          )}

          {active === 'Notifications' && (
            <div className="space-y-5">
              <h3 className="text-xl font-bold">Notification Preferences</h3>
              <p className={`text-sm ${muted}`}>
                Choose which notification preferences to enable.
              </p>
              {([
                ['assigned', 'Task Assigned', 'When a task is assigned to you.'],
                ['comments', 'Comments & Mentions', 'When someone mentions you or comments.'],
                ['deadlines', 'Due Date Reminders', 'Reminders for upcoming deadlines.']
              ] as const).map(([key, title, description]) => (
                <div key={key} className="flex items-center justify-between gap-3 border-b border-slate-500/20 pb-4">
                  <div>
                    <p className="font-semibold">{title}</p>
                    <p className={`text-sm ${muted}`}>{description}</p>
                  </div>
                  <button
                    onClick={() => toggleNotification(key)}
                    className={`h-7 w-12 shrink-0 rounded-full p-1 transition ${notifications[key] ? 'bg-indigo-600' : 'bg-slate-400'}`}
                    aria-label={`Toggle ${title}`}
                  >
                    <span className={`block h-5 w-5 rounded-full bg-white transition ${notifications[key] ? 'translate-x-5' : ''}`}/>
                  </button>
                </div>
              ))}
              <p className={`text-xs ${muted}`}>
                These preferences are currently local to this page.
              </p>
            </div>
          )}

          {active === 'Appearance' && (
            <div className="space-y-5">
              <h3 className="text-xl font-bold">Appearance</h3>
              <p className={`text-sm ${muted}`}>
                Choose how TaskFlow looks on your screen.
              </p>
              <div className="grid gap-4 sm:grid-cols-2">
                <button onClick={() => dark && onToggleTheme()}
                  className={`rounded-xl border p-5 text-left ${!dark ? 'border-indigo-500 bg-indigo-500/10' : 'border-slate-500/30'}`}>
                  <Sun className="mb-3 text-amber-500" size={28}/>
                  <p className="font-bold">Light Mode</p>
                  <p className={`text-sm ${muted}`}>Bright and clean.</p>
                </button>
                <button onClick={() => !dark && onToggleTheme()}
                  className={`rounded-xl border p-5 text-left ${dark ? 'border-indigo-500 bg-indigo-500/10' : 'border-slate-500/30'}`}>
                  <Moon className="mb-3 text-indigo-400" size={28}/>
                  <p className="font-bold">Dark Mode</p>
                  <p className={`text-sm ${muted}`}>Comfortable in low light.</p>
                </button>
              </div>
              <p className="text-sm text-emerald-500">
                <Check className="mr-1 inline" size={16}/>
                Current theme: {dark ? 'Dark' : 'Light'}
              </p>
            </div>
          )}

          {active === 'Security' && (
            <div className="space-y-5">
              <h3 className="text-xl font-bold">Security</h3>
              <div className="rounded-xl bg-emerald-500/10 p-5">
                <ShieldCheck className="mb-3 text-emerald-500" size={30}/>
                <p className="font-bold">Account Security</p>
                <p className={`mt-1 text-sm ${muted}`}>
                  Your account access is managed by TaskFlow authentication.
                </p>
              </div>
              <p className={`text-sm ${muted}`}>
                Password change and session management are not connected yet.
              </p>
            </div>
          )}

          {active === 'About' && (
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-indigo-600 p-3 text-white">
                  <Briefcase size={28}/>
                </div>
                <div>
                  <h3 className="text-xl font-bold">TaskFlow</h3>
                  <p className={`text-sm ${muted}`}>Collaborative workspace</p>
                </div>
              </div>
              <InfoField label="Application" value="TaskFlow"/>
              <InfoField label="Version" value="1.0.0"/>
              <p className={`text-sm ${muted}`}>
                Organize work, manage tasks and collaborate with your team.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

function InfoField({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-slate-500/20 p-4">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="break-all font-semibold">{value || 'Not available'}</p>
    </div>
  )
}
