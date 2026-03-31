import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Calendar, Activity, ClipboardList, Bell, AlertCircle, Clock, CheckCircle } from 'lucide-react'
import Layout from '../../components/Layout'
import StatCard from '../../components/StatCard'
import AppointmentTable from '../../components/AppointmentTable'
import { useAuth } from '../../context/AuthContext'
import API from '../../api/client'
import toast from 'react-hot-toast'

export default function PatientDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [appointments, setAppointments] = useState([])
  const [queueInfo, setQueueInfo] = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchData = async () => {
    try {
      const [aptRes, queueRes] = await Promise.all([
        API.get('/appointments'),
        API.get('/queue'),
      ])
      setAppointments(aptRes.data.appointments)
      const myQueue = queueRes.data.queue.find(
        (q) => q.patient_id === user.id && q.status !== 'done'
      )
      setQueueInfo(myQueue || null)
    } catch {
      toast.error('Failed to load dashboard data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  const today = new Date().toISOString().split('T')[0]
  const upcoming = appointments.filter((a) => a.status === 'scheduled')
  const todayApts = appointments.filter((a) => a.date === today)
  const completed  = appointments.filter((a) => a.status === 'completed')

  return (
    <Layout
      title={`Good morning, ${user.name.split(' ')[0]} 👋`}
      subtitle="Here's your health overview for today"
      actions={
        <button onClick={() => navigate('/patient/book')} className="btn-primary">
          <Calendar size={16} /> Book Appointment
        </button>
      }
    >
      {/* Queue alert banner */}
      {queueInfo && (
        <div className={`notification-slide rounded-xl border p-4 mb-6 flex items-center gap-4
          ${queueInfo.priority === 'high' ? 'bg-red-50 border-red-200' :
            queueInfo.priority === 'medium' ? 'bg-amber-50 border-amber-200' :
            'bg-blue-50 border-blue-200'}`}
        >
          <Bell size={20} className={queueInfo.priority === 'high' ? 'text-red-500' : queueInfo.priority === 'medium' ? 'text-amber-500' : 'text-blue-500'} />
          <div className="flex-1">
            <p className="font-semibold text-slate-800">You're currently in the queue!</p>
            <p className="text-sm text-slate-600">
              Position #{queueInfo.queue_position || '—'} · Priority:{' '}
              <span className="font-medium capitalize">{queueInfo.priority}</span> ·
              Severity Score: <span className="font-bold">{queueInfo.severity_score}/100</span>
            </p>
          </div>
          <button onClick={fetchData} className="btn-secondary text-xs">Refresh</button>
        </div>
      )}

      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Upcoming" value={upcoming.length} subtitle="Scheduled appointments" icon={Calendar} color="blue" />
        <StatCard title="Today" value={todayApts.length} subtitle="Appointments today" icon={Clock} color="amber" />
        <StatCard title="Completed" value={completed.length} subtitle="Past appointments" icon={CheckCircle} color="emerald" />
        <StatCard
          title="Queue Status"
          value={queueInfo ? `#${queueInfo.queue_position || '?'}` : 'N/A'}
          subtitle={queueInfo ? 'Your queue position' : 'Not in queue'}
          icon={Activity}
          color={queueInfo ? 'red' : 'slate'}
        />
      </div>

      {/* Quick actions */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        {[
          { label: 'Book Appointment', desc: 'Schedule a new visit', icon: Calendar, action: () => navigate('/patient/book'), color: 'blue' },
          { label: 'My Appointments', desc: 'View all your bookings', icon: ClipboardList, action: () => navigate('/patient/appointments'), color: 'indigo' },
          { label: 'Enter Symptoms', desc: 'Get AI triage score', icon: Activity, action: () => {
            if (upcoming[0]) navigate(`/patient/symptoms/${upcoming[0].id}`)
            else toast('Book an appointment first')
          }, color: 'emerald' },
        ].map(({ label, desc, icon: Icon, action, color }) => (
          <button
            key={label}
            onClick={action}
            className={`card text-left hover:shadow-card-hover group cursor-pointer border-2
              ${color === 'blue' ? 'hover:border-blue-200' : color === 'indigo' ? 'hover:border-indigo-200' : 'hover:border-emerald-200'}`}
          >
            <div className={`w-10 h-10 rounded-xl mb-3 flex items-center justify-center transition-transform group-hover:scale-110
              ${color === 'blue' ? 'bg-blue-100 text-blue-600' : color === 'indigo' ? 'bg-indigo-100 text-indigo-600' : 'bg-emerald-100 text-emerald-600'}`}>
              <Icon size={20} />
            </div>
            <p className="font-semibold text-slate-800">{label}</p>
            <p className="text-xs text-slate-400 mt-0.5">{desc}</p>
          </button>
        ))}
      </div>

      {/* Upcoming appointments table */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="section-title mb-0">Upcoming Appointments</h3>
          <button onClick={() => navigate('/patient/appointments')} className="text-sm text-blue-600 hover:text-blue-700 font-medium">
            View all →
          </button>
        </div>
        {loading ? (
          <div className="py-8 text-center text-slate-400">
            <div className="w-8 h-8 border-2 border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            Loading...
          </div>
        ) : (
          <AppointmentTable
            appointments={upcoming.slice(0, 5)}
            role="patient"
            onRefresh={fetchData}
          />
        )}
      </div>
    </Layout>
  )
}
