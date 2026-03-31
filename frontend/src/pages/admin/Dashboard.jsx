import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Users, Calendar, Stethoscope, Activity, TrendingUp, UserCheck, RefreshCw } from 'lucide-react'
import Layout from '../../components/Layout'
import StatCard from '../../components/StatCard'
import API from '../../api/client'
import toast from 'react-hot-toast'

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [stats, setStats]                  = useState(null)
  const [reports, setReports]              = useState(null)
  const [loading, setLoading]              = useState(true)

  const fetchData = async () => {
    try {
      const [statsRes, reportsRes] = await Promise.all([
        API.get('/admin/stats'),
        API.get('/admin/reports'),
      ])
      setStats(statsRes.data.stats)
      setReports(reportsRes.data)
    } catch {
      toast.error('Failed to load admin data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  if (loading) {
    return (
      <Layout title="Admin Dashboard">
        <div className="py-20 text-center text-slate-400">
          <div className="w-10 h-10 border-2 border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Loading system data...
        </div>
      </Layout>
    )
  }

  const s = stats || {}

  return (
    <Layout
      title="Admin Dashboard"
      subtitle="System overview and management"
      actions={
        <button onClick={fetchData} className="btn-secondary">
          <RefreshCw size={15} /> Refresh
        </button>
      }
    >
      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <StatCard title="Total Patients"       value={s.totalPatients || 0}              icon={Users}       color="blue"    subtitle="Registered patients" />
        <StatCard title="Doctors"              value={s.totalDoctors || 0}               icon={Stethoscope} color="indigo"  subtitle="Active physicians" />
        <StatCard title="Total Appointments"   value={s.totalAppointments || 0}          icon={Calendar}    color="amber"   subtitle="All time" />
        <StatCard title="Today's Appointments" value={s.appointmentsToday || 0}          icon={Activity}    color="emerald" subtitle="Scheduled for today" />
        <StatCard title="Queue (Waiting)"      value={s.queueSize || 0}                  icon={Users}       color="red"     subtitle={`${s.highPriorityQueue || 0} urgent`} />
        <StatCard title="Completed"            value={s.completedAppointments || 0}      icon={UserCheck}   color="emerald" subtitle="Finished consultations" />
        <StatCard title="Cancelled"            value={s.cancelledAppointments || 0}      icon={Calendar}    color="slate"   subtitle="Cancelled bookings" />
        <StatCard title="Avg Severity Score"   value={Math.round(s.avgSeverityScore || 0)} icon={TrendingUp}  color="purple"  subtitle="AI triage average" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Appointments by status */}
        <div className="card">
          <h3 className="section-title">Appointments by Status</h3>
          {(reports?.appointmentsByStatus || []).map(({ status, count }) => {
            const total = s.totalAppointments || 1
            const pct   = Math.round((count / total) * 100)
            const colors = { scheduled: 'bg-blue-500', completed: 'bg-emerald-500', cancelled: 'bg-slate-400', 'in-progress': 'bg-amber-500' }
            return (
              <div key={status} className="mb-3">
                <div className="flex justify-between text-sm mb-1">
                  <span className="capitalize font-medium text-slate-700">{status}</span>
                  <span className="text-slate-500">{count} ({pct}%)</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full transition-all duration-700 ${colors[status] || 'bg-blue-400'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>

        {/* Doctor performance */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title mb-0">Doctor Performance</h3>
            <button onClick={() => navigate('/admin/users')} className="text-sm text-blue-600 hover:underline font-medium">
              Manage →
            </button>
          </div>
          <div className="space-y-3">
            {(reports?.appointmentsByDoctor || []).map((doc) => (
              <div key={doc.doctor_name} className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-sm">
                    {doc.doctor_name.split(' ').map((n) => n[0]).join('').substring(0, 2)}
                  </div>
                  <div>
                    <p className="font-semibold text-sm text-slate-800">{doc.doctor_name}</p>
                    <p className="text-xs text-slate-400">{doc.specialization}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-slate-800">{doc.total} total</p>
                  <p className="text-xs text-emerald-600 font-medium">{doc.completed} completed</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Priority distribution */}
        <div className="card">
          <h3 className="section-title">AI Priority Distribution</h3>
          <div className="flex items-end gap-4 h-32">
            {(reports?.priorityDistribution || []).map(({ priority, count }) => {
              const max   = Math.max(...(reports.priorityDistribution || []).map((p) => p.count), 1)
              const pct   = Math.round((count / max) * 100)
              const colors = { high: 'bg-red-400', medium: 'bg-amber-400', low: 'bg-emerald-400' }
              return (
                <div key={priority} className="flex flex-col items-center flex-1 gap-2">
                  <span className="text-sm font-bold text-slate-700">{count}</span>
                  <div className="w-full flex flex-col justify-end" style={{ height: '80px' }}>
                    <div
                      className={`w-full rounded-t-lg ${colors[priority] || 'bg-blue-400'} transition-all duration-700`}
                      style={{ height: `${pct}%`, minHeight: '8px' }}
                    />
                  </div>
                  <span className="text-xs font-medium capitalize text-slate-500">{priority}</span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Recent activity */}
        <div className="card">
          <div className="flex items-center justify-between mb-4">
            <h3 className="section-title mb-0">Recent Activity</h3>
          </div>
          <div className="space-y-2">
            {(reports?.recentActivity || []).slice(0, 6).map((act, i) => (
              <div key={i} className="flex items-center gap-3 py-2 border-b border-slate-50 last:border-0">
                <div className={`w-2 h-2 rounded-full flex-shrink-0
                  ${act.status === 'completed' ? 'bg-emerald-400' :
                    act.status === 'cancelled' ? 'bg-slate-300' :
                    act.status === 'in-progress' ? 'bg-amber-400' : 'bg-blue-400'}`}
                />
                <div className="flex-1">
                  <p className="text-sm text-slate-700">
                    <span className="font-medium">{act.patient_name}</span>
                    {' ↔ '}
                    <span className="font-medium">{act.doctor_name}</span>
                  </p>
                  <p className="text-xs text-slate-400">{act.date} · {act.status}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Layout>
  )
}
