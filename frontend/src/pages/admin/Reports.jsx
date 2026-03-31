import { useState, useEffect } from 'react'
import { BarChart2, RefreshCw } from 'lucide-react'
import Layout from '../../components/Layout'
import API from '../../api/client'
import toast from 'react-hot-toast'

export default function Reports() {
  const [data, setData]    = useState(null)
  const [stats, setStats]  = useState(null)
  const [loading, setLoading] = useState(true)

  const fetchData = async () => {
    setLoading(true)
    try {
      const [rRes, sRes] = await Promise.all([
        API.get('/admin/reports'),
        API.get('/admin/stats'),
      ])
      setData(rRes.data)
      setStats(sRes.data.stats)
    } catch {
      toast.error('Failed to load report data')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  if (loading) {
    return (
      <Layout title="Reports">
        <div className="py-20 text-center text-slate-400">
          <div className="w-10 h-10 border-2 border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Generating reports...
        </div>
      </Layout>
    )
  }

  const priorityColors = { high: '#ef4444', medium: '#f59e0b', low: '#22c55e' }
  const statusColors   = { scheduled: '#3b82f6', completed: '#22c55e', cancelled: '#94a3b8', 'in-progress': '#f59e0b' }

  return (
    <Layout
      title="System Reports"
      subtitle="Analytics and statistics overview"
      actions={
        <button onClick={fetchData} className="btn-secondary">
          <RefreshCw size={15} /> Refresh
        </button>
      }
    >
      {/* KPI summary row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        {[
          { label: 'Total Appointments', value: stats?.totalAppointments || 0, color: 'text-blue-600'   },
          { label: 'Completion Rate',    value: `${stats?.totalAppointments ? Math.round((stats.completedAppointments / stats.totalAppointments) * 100) : 0}%`, color: 'text-emerald-600' },
          { label: 'Cancellation Rate',  value: `${stats?.totalAppointments ? Math.round((stats.cancelledAppointments / stats.totalAppointments) * 100) : 0}%`, color: 'text-red-500'     },
          { label: 'Avg Severity Score', value: Math.round(stats?.avgSeverityScore || 0), color: 'text-amber-600'  },
        ].map(({ label, value, color }) => (
          <div key={label} className="card text-center">
            <p className={`text-3xl font-extrabold ${color}`}>{value}</p>
            <p className="text-xs text-slate-400 mt-1 font-medium">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        {/* Appointments by status — horizontal bar chart */}
        <div className="card">
          <h3 className="section-title flex items-center gap-2">
            <BarChart2 size={18} className="text-blue-500" /> Appointments by Status
          </h3>
          <div className="space-y-4">
            {(data?.appointmentsByStatus || []).map(({ status, count }) => {
              const total = stats?.totalAppointments || 1
              const pct = Math.round((count / total) * 100)
              return (
                <div key={status}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-medium text-slate-700 capitalize">{status.replace('-', ' ')}</span>
                    <span className="text-slate-500 font-semibold">{count} ({pct}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                    <div
                      className="h-3 rounded-full transition-all duration-700"
                      style={{ width: `${pct}%`, backgroundColor: statusColors[status] || '#3b82f6' }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* AI Priority Distribution — visual donut-style */}
        <div className="card">
          <h3 className="section-title">AI Triage Priority Breakdown</h3>
          <div className="space-y-4">
            {(data?.priorityDistribution || []).map(({ priority, count }) => {
              const total = (data?.priorityDistribution || []).reduce((s, p) => s + p.count, 0) || 1
              const pct = Math.round((count / total) * 100)
              const labels = { high: '🔴 High (71–100)', medium: '🟡 Medium (31–70)', low: '🟢 Low (0–30)' }
              return (
                <div key={priority}>
                  <div className="flex justify-between text-sm mb-1.5">
                    <span className="font-medium text-slate-700">{labels[priority] || priority}</span>
                    <span className="font-semibold" style={{ color: priorityColors[priority] || '#3b82f6' }}>
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-3 overflow-hidden">
                    <div
                      className="h-3 rounded-full transition-all duration-700"
                      style={{ width: `${pct}%`, backgroundColor: priorityColors[priority] || '#3b82f6' }}
                    />
                  </div>
                </div>
              )
            })}
            {!data?.priorityDistribution?.length && (
              <p className="text-slate-400 text-sm text-center py-4">No symptom data yet</p>
            )}
          </div>
        </div>
      </div>

      {/* Doctor performance table */}
      <div className="card">
        <h3 className="section-title">Doctor Performance Report</h3>
        <div className="overflow-x-auto rounded-xl border border-slate-100">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-100">
              <tr>
                <th className="table-header">Doctor</th>
                <th className="table-header">Specialization</th>
                <th className="table-header">Total Patients</th>
                <th className="table-header">Completed</th>
                <th className="table-header">Completion Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {(data?.appointmentsByDoctor || []).map((doc) => {
                const rate = doc.total ? Math.round((doc.completed / doc.total) * 100) : 0
                return (
                  <tr key={doc.doctor_name} className="table-row">
                    <td className="table-cell font-semibold">{doc.doctor_name}</td>
                    <td className="table-cell text-slate-500">{doc.specialization}</td>
                    <td className="table-cell font-bold text-slate-800">{doc.total}</td>
                    <td className="table-cell text-emerald-600 font-medium">{doc.completed}</td>
                    <td className="table-cell">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-slate-100 rounded-full h-2">
                          <div
                            className="h-2 rounded-full bg-emerald-400 transition-all duration-700"
                            style={{ width: `${rate}%` }}
                          />
                        </div>
                        <span className="text-xs font-medium text-slate-600 w-10 text-right">{rate}%</span>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {!data?.appointmentsByDoctor?.length && (
            <div className="py-12 text-center text-slate-400">
              <BarChart2 size={36} className="mx-auto mb-3 opacity-30" />
              <p>No report data available yet</p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
