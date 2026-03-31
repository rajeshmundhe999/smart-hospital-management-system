import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Cross, Loader2, UserPlus } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'

const SPECIALIZATIONS = [
  'General Medicine', 'Cardiology', 'Dermatology', 'Neurology',
  'Orthopedics', 'Pediatrics', 'Psychiatry', 'Emergency Medicine',
  'Ophthalmology', 'ENT', 'Gynecology', 'Oncology',
]

export default function Register() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    role: 'patient', phone: '', gender: '', date_of_birth: '',
    address: '', specialization: 'General Medicine',
  })

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password !== form.confirmPassword) {
      toast.error('Passwords do not match')
      return
    }
    setLoading(true)
    try {
      const user = await register(form)
      toast.success(`Welcome, ${user.name}! Account created.`)
      const redirects = { patient: '/patient', doctor: '/doctor', admin: '/admin' }
      navigate(redirects[user.role] || '/')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-6">
          <div className="inline-flex items-center gap-2 text-white mb-2">
            <Cross size={22} className="text-blue-200" />
            <span className="text-xl font-bold">MediCare Pro</span>
          </div>
          <h1 className="text-3xl font-bold text-white">Create Your Account</h1>
          <p className="text-blue-200 mt-1">Join the smart hospital management system</p>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Role selector */}
            <div>
              <label className="label">I am a...</label>
              <div className="grid grid-cols-3 gap-3">
                {['patient', 'doctor', 'admin'].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setForm({ ...form, role: r })}
                    className={`p-3 rounded-xl border-2 text-sm font-medium transition-all capitalize
                      ${form.role === r
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-slate-200 text-slate-500 hover:border-slate-300'
                      }`}
                  >
                    {r === 'patient' ? '🧑‍⚕️' : r === 'doctor' ? '👨‍⚕️' : '⚙️'} {r.charAt(0).toUpperCase() + r.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {/* Two-col row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Full Name <span className="text-red-500">*</span></label>
                <input id="name" type="text" className="input-field" placeholder="Your full name" value={form.name} onChange={set('name')} required />
              </div>
              <div>
                <label className="label">Email Address <span className="text-red-500">*</span></label>
                <input id="email" type="email" className="input-field" placeholder="you@example.com" value={form.email} onChange={set('email')} required />
              </div>
              <div>
                <label className="label">Password <span className="text-red-500">*</span></label>
                <input id="password" type="password" className="input-field" placeholder="Min 6 characters" value={form.password} onChange={set('password')} required minLength={6} />
              </div>
              <div>
                <label className="label">Confirm Password <span className="text-red-500">*</span></label>
                <input id="confirmPassword" type="password" className="input-field" placeholder="Repeat password" value={form.confirmPassword} onChange={set('confirmPassword')} required />
              </div>
              <div>
                <label className="label">Phone Number</label>
                <input id="phone" type="tel" className="input-field" placeholder="+1-555-0000" value={form.phone} onChange={set('phone')} />
              </div>
              <div>
                <label className="label">Gender</label>
                <select id="gender" className="input-field" value={form.gender} onChange={set('gender')}>
                  <option value="">Select gender</option>
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                  <option>Prefer not to say</option>
                </select>
              </div>
              <div>
                <label className="label">Date of Birth</label>
                <input id="dob" type="date" className="input-field" value={form.date_of_birth} onChange={set('date_of_birth')} />
              </div>
              {form.role === 'doctor' && (
                <div>
                  <label className="label">Specialization <span className="text-red-500">*</span></label>
                  <select id="specialization" className="input-field" value={form.specialization} onChange={set('specialization')}>
                    {SPECIALIZATIONS.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </div>
              )}
            </div>

            <div>
              <label className="label">Address</label>
              <input id="address" type="text" className="input-field" placeholder="Your address" value={form.address} onChange={set('address')} />
            </div>

            <button
              type="submit"
              id="register-btn"
              disabled={loading}
              className="btn-primary w-full justify-center py-3 text-base mt-2"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : <UserPlus size={18} />}
              {loading ? 'Creating account...' : 'Create Account'}
            </button>
          </form>

          <p className="text-center text-sm text-slate-500 mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-blue-600 font-semibold hover:text-blue-700">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
