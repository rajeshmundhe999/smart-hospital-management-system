import { NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  LayoutDashboard, Calendar, ClipboardList, Users,
  Activity, LogOut, Stethoscope, Settings, FileText,
  UserCircle, Bell, ChevronRight, Cross,
} from 'lucide-react'

const patientNav = [
  { to: '/patient', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/patient/appointments', icon: Calendar, label: 'My Appointments' },
  { to: '/patient/book', icon: ClipboardList, label: 'Book Appointment' },
]

const doctorNav = [
  { to: '/doctor', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/doctor/queue', icon: Activity, label: 'Patient Queue' },
]

const adminNav = [
  { to: '/admin', icon: LayoutDashboard, label: 'Dashboard', end: true },
  { to: '/admin/users', icon: Users, label: 'Manage Users' },
  { to: '/admin/reports', icon: FileText, label: 'Reports' },
]

const navByRole = { patient: patientNav, doctor: doctorNav, admin: adminNav }
const roleColors = { patient: 'from-blue-800 to-blue-900', doctor: 'from-indigo-800 to-indigo-900', admin: 'from-slate-800 to-slate-900' }
const roleLabels = { patient: 'Patient Portal', doctor: 'Doctor Portal', admin: 'Admin Portal' }

export default function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const navItems = navByRole[user?.role] || []

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <aside className={`w-64 min-h-screen flex flex-col bg-gradient-to-b ${roleColors[user?.role] || 'from-blue-800 to-blue-900'} text-white shadow-2xl`}>
      {/* Logo */}
      <div className="px-6 py-6 border-b border-white/10">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-white/10 rounded-xl flex items-center justify-center backdrop-blur-sm">
            <Cross size={18} className="text-blue-200" />
          </div>
          <div>
            <h1 className="font-bold text-base leading-tight text-white">MediCare Pro</h1>
            <p className="text-xs text-blue-200/80">{roleLabels[user?.role]}</p>
          </div>
        </div>
      </div>

      {/* User card */}
      <div className="px-4 py-4 border-b border-white/10">
        <div className="flex items-center gap-3 bg-white/10 rounded-xl p-3">
          <div className="w-9 h-9 bg-blue-400/30 rounded-full flex items-center justify-center flex-shrink-0">
            <UserCircle size={22} className="text-blue-100" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">{user?.name}</p>
            <p className="text-xs text-blue-200/70 capitalize">{user?.role}</p>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1">
        <p className="px-3 py-1.5 text-xs font-semibold text-blue-200/60 uppercase tracking-wider">Navigation</p>
        {navItems.map(({ to, icon: Icon, label, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group
              ${isActive
                ? 'bg-white/20 text-white shadow-sm'
                : 'text-blue-100/80 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon size={18} className={isActive ? 'text-white' : 'text-blue-200/70 group-hover:text-blue-100'} />
                <span className="flex-1">{label}</span>
                {isActive && <ChevronRight size={14} className="opacity-60" />}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Bottom actions */}
      <div className="px-3 py-4 border-t border-white/10 space-y-1">
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-300 hover:bg-red-500/20 hover:text-red-200 transition-all duration-200"
        >
          <LogOut size={18} />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  )
}
