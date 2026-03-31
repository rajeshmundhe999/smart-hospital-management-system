import { useNavigate } from 'react-router-dom'
import { Calendar, Clock, User, Stethoscope, Eye, XCircle, Activity } from 'lucide-react'
import API from '../api/client'
import toast from 'react-hot-toast'

function StatusBadge({ status }) {
  const map = {
    scheduled:   'status-scheduled',
    completed:   'status-completed',
    cancelled:   'status-cancelled',
    'in-progress': 'status-in-progress',
  }
  const labels = {
    scheduled: 'Scheduled', completed: 'Completed',
    cancelled: 'Cancelled', 'in-progress': 'In Progress',
  }
  return <span className={map[status] || 'status-scheduled'}>{labels[status] || status}</span>
}

function PriorityBadge({ priority }) {
  if (!priority) return null
  const map = { high: 'badge-high', medium: 'badge-medium', low: 'badge-low' }
  const icons = { high: '🔴', medium: '🟡', low: '🟢' }
  return (
    <span className={map[priority] || 'badge-low'}>
      {icons[priority]} {priority.charAt(0).toUpperCase() + priority.slice(1)}
    </span>
  )
}

export default function AppointmentTable({ appointments = [], role, onRefresh }) {
  const navigate = useNavigate()

  const handleCancel = async (id) => {
    if (!confirm('Cancel this appointment?')) return
    try {
      await API.delete(`/appointments/${id}`)
      toast.success('Appointment cancelled')
      onRefresh?.()
    } catch {
      toast.error('Failed to cancel')
    }
  }

  if (!appointments.length) {
    return (
      <div className="text-center py-12 text-slate-400">
        <Calendar size={40} className="mx-auto mb-3 opacity-30" />
        <p className="font-medium">No appointments found</p>
        <p className="text-sm mt-1">Book your first appointment to get started</p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-100">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 border-b border-slate-100">
          <tr>
            <th className="table-header">Patient / Doctor</th>
            <th className="table-header">Date & Time</th>
            <th className="table-header">Reason</th>
            <th className="table-header">Priority</th>
            <th className="table-header">Status</th>
            <th className="table-header">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-50">
          {appointments.map((apt) => (
            <tr key={apt.id} className="table-row">
              <td className="table-cell">
                <div className="flex flex-col">
                  {role === 'patient' ? (
                    <span className="font-medium text-slate-800 flex items-center gap-1.5">
                      <Stethoscope size={13} className="text-blue-500" />
                      {apt.doctor_name}
                    </span>
                  ) : (
                    <span className="font-medium text-slate-800 flex items-center gap-1.5">
                      <User size={13} className="text-blue-500" />
                      {apt.patient_name}
                    </span>
                  )}
                  <span className="text-xs text-slate-400 mt-0.5">{apt.specialization || apt.patient_email}</span>
                </div>
              </td>
              <td className="table-cell">
                <div className="flex flex-col">
                  <span className="flex items-center gap-1.5 font-medium text-slate-700">
                    <Calendar size={13} className="text-slate-400" />
                    {apt.date}
                  </span>
                  <span className="flex items-center gap-1.5 text-slate-400 text-xs mt-0.5">
                    <Clock size={12} />
                    {apt.time_slot}
                  </span>
                </div>
              </td>
              <td className="table-cell max-w-[180px]">
                <span className="text-slate-600 truncate block">{apt.reason || '—'}</span>
              </td>
              <td className="table-cell">
                <PriorityBadge priority={apt.symptom_priority} />
              </td>
              <td className="table-cell">
                <StatusBadge status={apt.status} />
              </td>
              <td className="table-cell">
                <div className="flex items-center gap-1.5">
                  {role === 'patient' && apt.status === 'scheduled' && (
                    <>
                      <button
                        onClick={() => navigate(`/patient/symptoms/${apt.id}`)}
                        className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors"
                        title="Enter Symptoms"
                      >
                        <Activity size={15} />
                      </button>
                      <button
                        onClick={() => handleCancel(apt.id)}
                        className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 transition-colors"
                        title="Cancel"
                      >
                        <XCircle size={15} />
                      </button>
                    </>
                  )}
                  {role === 'doctor' && (
                    <>
                      <button
                        onClick={() => navigate(`/doctor/patient/${apt.patient_id}`)}
                        className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 transition-colors"
                        title="View Patient"
                      >
                        <Eye size={15} />
                      </button>
                      {apt.status === 'in-progress' && (
                        <button
                          onClick={() => navigate(`/doctor/prescription/${apt.id}`)}
                          className="p-1.5 rounded-lg text-emerald-600 hover:bg-emerald-50 transition-colors"
                          title="Add Prescription"
                        >
                          <Activity size={15} />
                        </button>
                      )}
                    </>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
