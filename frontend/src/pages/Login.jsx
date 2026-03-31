import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Cross, Eye, EyeOff, Loader2, LogIn } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

const DEMO_ACCOUNTS = [
  { role: 'Patient',  email: 'alice@example.com',      password: 'patient123', color: 'blue'    },
  { role: 'Doctor',   email: 'dr.smith@hospital.com',  password: 'doctor123',  color: 'indigo'  },
  { role: 'Admin',    email: 'admin@hospital.com',      password: 'admin123',   color: 'slate'   },
]

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ email: '', password: '' })
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const user = await login(form.email, form.password)
      toast.success(`Welcome back, ${user.name}!`)
      const redirects = { patient: '/patient', doctor: '/doctor', admin: '/admin' }
      navigate(redirects[user.role] || '/')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Login failed. Check credentials.')
    } finally {
      setLoading(false)
    }
  }

  const fillDemo = (email, password) => {
    setForm({ email, password })
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 flex">
      {/* Left brand panel */}
      <div className="hidden lg:flex flex-col justify-center px-16 w-1/2 text-white">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center backdrop-blur-sm">
            <Cross size={24} className="text-blue-200" />
          </div>
          <div>
            <h1 className="text-2xl font-bold">MediCare Pro</h1>
            <p className="text-blue-200 text-sm">Smart Hospital System</p>
          </div>
        </div>

        <h2 className="text-4xl font-bold leading-tight mb-4">
          AI-Powered<br />Patient Triage<br />& Management
        </h2>
        <p className="text-blue-200 text-lg mb-10">
          Intelligent symptom scoring, smart queue prioritization, and seamless appointment management — all in one platform.
        </p>

        <div className="grid grid-cols-1 gap-3">
          {[
            { emoji: '🤖', title: 'Gemini AI Triage',      desc: 'Severity scoring in seconds'     },
            { emoji: '📊', title: 'Smart Queue',           desc: 'Priority + FIFO algorithm'       },
            { emoji: '🏥', title: 'Multi-Role Dashboards', desc: 'Patient · Doctor · Admin'        },
          ].map((f) => (
            <div key={f.title} className="flex items-center gap-4 bg-white/10 rounded-xl px-4 py-3 backdrop-blur-sm">
              <span className="text-2xl">{f.emoji}</span>
              <div>
                <p className="font-semibold text-sm">{f.title}</p>
                <p className="text-blue-200/70 text-xs">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Right login panel */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-2xl p-8">
            {/* Mobile logo */}
            <div className="flex lg:hidden items-center gap-2 mb-6">
              <Cross size={20} className="text-blue-600" />
              <span className="font-bold text-blue-900 text-lg">MediCare Pro</span>
            </div>

            <h2 className="text-2xl font-bold text-slate-900 mb-1">Sign in</h2>
            <p className="text-slate-500 text-sm mb-6">Access your hospital dashboard</p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Email Address</label>
                <input
                  id="email"
                  type="email"
                  className="input-field"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                  autoComplete="email"
                />
              </div>

              <div>
                <label className="label">Password</label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPass ? 'text' : 'password'}
                    className="input-field pr-10"
                    placeholder="Your password"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    required
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(!showPass)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                id="login-btn"
                disabled={loading}
                className="btn-primary w-full justify-center py-3 text-base"
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : <LogIn size={18} />}
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            {/* Demo accounts */}
            <div className="mt-6">
              <p className="text-xs text-slate-400 text-center mb-3 font-medium">— Demo Accounts (click to fill) —</p>
              <div className="grid grid-cols-3 gap-2">
                {DEMO_ACCOUNTS.map(({ role, email, password, color }) => (
                  <button
                    key={role}
                    id={`demo-${role.toLowerCase()}`}
                    type="button"
                    onClick={() => fillDemo(email, password)}
                    className={`text-xs p-2.5 rounded-xl border-2 transition-all font-medium
                      ${color === 'blue' ? 'border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-100' :
                        color === 'indigo' ? 'border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100' :
                        'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'}`}
                  >
                    <div className="text-lg mb-0.5">
                      {role === 'Patient' ? '🧑‍⚕️' : role === 'Doctor' ? '👨‍⚕️' : '⚙️'}
                    </div>
                    {role}
                  </button>
                ))}
              </div>
            </div>

            <p className="text-center text-sm text-slate-500 mt-5">
              Don't have an account?{' '}
              <Link to="/register" className="text-blue-600 font-semibold hover:text-blue-700">
                Create one
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
