import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Activity, Calendar, Users, CheckCircle, Clock, RefreshCw } from 'lucide-react'
import Layout from '../../components/Layout'
import StatCard from '../../components/StatCard'
import AppointmentTable from '../../components/AppointmentTable'
import QueueDisplay from '../../components/QueueDisplay'
import { useAuth } from '../../context/AuthContext'
import API from '../../api/client'
import toast from 'react-hot-toast'

export default function DoctorDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [appointments, setAppointments] = useState([])
  const [queue, setQueue]               = useState([])
  const [loading, setLoading]           = useState(true)

  const fetchData = async () => {
    try {
      const [aptRes, qRes] = await Promise.all([
        API.get('/appointments'),
        API.get('/queue'),
      ])
      setAppointments(aptRes.data.appointments)
      setQueue(qRes.data.queue.filter((q) => q.status !== 'done'))
    } catch {
      toast.error('Failed to load dashboard')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  const today = new Date().toISOString().split('T')[0]
  const todayApts   = appointments.filter((a) => a.date === today)
  const completed   = appointments.filter((a) => a.status === 'completed')
  const inProgress  = appointments.filter((a) => a.status === 'in-progress')
  const queueSize   = queue.filter((q) => q.status === 'waiting').length
  const highPri     = queue.filter((q) => q.priority === 'high').length

  return (
    <Layout
      title={`Welcome, ${user.name} 👨‍⚕️`}
      subtitle="Manage your patients and queue efficiently"
      actions={
        <button onClick={fetchData} className="btn-secondary">
          <RefreshCw size={15} /> Refresh
        </button>
      }
    >
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Today's Appointments" value={todayApts.length} icon={Calendar} color="blue" subtitle="Scheduled for today" />
        <StatCard title="Queue Waiting" value={queueSize} icon={Users} color="amber" subtitle={`${highPri} high priority`} />
        <StatCard title="In Progress" value={inProgress.length} icon={Activity} color="red" subtitle="Currently being seen" />
        <StatCard title="Completed Today" value={completed.filter((a) => a.date === today).length} icon={CheckCircle} color="emerald" subtitle="Finished consultations" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Live Queue (3/5 width) */}
        <div className="lg:col-span-3 card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title mb-0">Live Patient Queue</h3>
            <div className="flex gap-2">
              {highPri > 0 && (
                <span className="text-xs font-semibold bg-red-100 text-red-600 px-2.5 py-1 rounded-full animate-pulse">
                  🔴 {highPri} Urgent
                </span>
              )}
              <button onClick={() => navigate('/doctor/queue')} className="text-xs text-blue-600 hover:text-blue-700 font-medium">
                Full View →
              </button>
            </div>
          </div>
          {loading ? (
            <div className="py-8 text-center text-slate-400">
              <div className="w-8 h-8 border-2 border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              Loading queue...
            </div>
          ) : (
            <QueueDisplay queue={queue.slice(0, 5)} isDoctor onRefresh={fetchData} />
          )}
        </div>

        {/* Today's appointments (2/5 width) */}
        <div className="lg:col-span-2 card">
          <h3 className="section-title">Today's Schedule</h3>
          {loading ? (
            <p className="text-slate-400 text-sm">Loading...</p>
          ) : todayApts.length === 0 ? (
            <div className="text-center py-8 text-slate-400">
              <Calendar size={32} className="mx-auto mb-2 opacity-30" />
              <p className="text-sm">No appointments today</p>
            </div>
          ) : (
            <div className="space-y-3">
              {todayApts.map((apt) => (
                <div
                  key={apt.id}
                  onClick={() => navigate(`/doctor/patient/${apt.patient_id}`)}
                  className="p-3 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/50 cursor-pointer transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold text-sm text-slate-800">{apt.patient_name}</p>
                      <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                        <Clock size={11} /> {apt.time_slot}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className={`text-xs font-medium capitalize px-2 py-0.5 rounded-full
                        ${apt.status === 'completed' ? 'bg-emerald-100 text-emerald-700' :
                          apt.status === 'in-progress' ? 'bg-amber-100 text-amber-700' :
                          'bg-blue-100 text-blue-700'}`}>
                        {apt.status}
                      </span>
                      {apt.symptom_priority && (
                        <p className="text-xs text-slate-400 mt-0.5 capitalize">
                          {apt.symptom_priority === 'high' ? '🔴' : apt.symptom_priority === 'medium' ? '🟡' : '🟢'} {apt.symptom_priority}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
