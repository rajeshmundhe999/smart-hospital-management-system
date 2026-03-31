import { useNavigate } from 'react-router-dom'
import { User, Clock, AlertTriangle, ChevronRight, CheckCircle, Loader } from 'lucide-react'
import API from '../api/client'
import toast from 'react-hot-toast'

function PriorityBadge({ priority, score }) {
  const cfg = {
    high:   { cls: 'badge-high',   icon: '🔴', label: 'High' },
    medium: { cls: 'badge-medium', icon: '🟡', label: 'Medium' },
    low:    { cls: 'badge-low',    icon: '🟢', label: 'Low' },
  }
  const c = cfg[priority] || cfg.low
  return (
    <span className={c.cls}>
      {c.icon} {c.label} {score !== undefined && `(${score})`}
    </span>
  )
}

function StatusIcon({ status }) {
  if (status === 'in-progress') return <Loader size={16} className="text-amber-500 animate-spin" />
  if (status === 'done') return <CheckCircle size={16} className="text-emerald-500" />
  return <Clock size={16} className="text-slate-400" />
}

export default function QueueDisplay({ queue = [], isDoctor = false, onRefresh }) {
  const navigate = useNavigate()

  const handleNext = async (entryId) => {
    try {
      await API.put(`/queue/${entryId}/next`)
      toast.success('Queue advanced — next patient called!')
      onRefresh?.()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to advance queue')
    }
  }

  const handleCall = async (entryId) => {
    try {
      await API.put(`/queue/${entryId}/call`)
      toast.success('Patient called!')
      onRefresh?.()
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed')
    }
  }

  if (!queue.length) {
    return (
      <div className="text-center py-12 text-slate-400">
        <CheckCircle size={40} className="mx-auto mb-3 opacity-30" />
        <p className="font-medium">Queue is empty</p>
        <p className="text-sm mt-1">No patients currently waiting</p>
      </div>
    )
  }

  return (
    <div className="space-y-3">
      {queue.map((entry, idx) => {
        const isActive = entry.status === 'in-progress'
        const isDone = entry.status === 'done'

        return (
          <div
            key={entry.id}
            className={`rounded-xl border p-4 transition-all duration-200 ${
              isActive
                ? 'border-amber-200 bg-amber-50 shadow-sm'
                : isDone
                ? 'border-emerald-100 bg-emerald-50/50 opacity-70'
                : 'border-slate-100 bg-white hover:border-blue-100 hover:shadow-sm'
            }`}
          >
            <div className="flex items-center gap-4">
              {/* Position number */}
              <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 font-bold text-sm
                ${isActive ? 'bg-amber-400 text-white' : isDone ? 'bg-emerald-400 text-white' : 'bg-slate-100 text-slate-600'}`}>
                {isActive ? <Loader size={16} className="animate-spin" /> : isDone ? '✓' : (entry.queue_position || idx + 1)}
              </div>

              {/* Patient info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-slate-800">{entry.patient_name}</span>
                  <PriorityBadge priority={entry.priority} score={entry.severity_score} />
                  {isActive && (
                    <span className="text-xs font-medium text-amber-600 bg-amber-100 px-2 py-0.5 rounded-full animate-pulse">
                      Currently Being Seen
                    </span>
                  )}
                </div>
                <div className="mt-1 flex items-center gap-3 text-xs text-slate-400">
                  <span className="flex items-center gap-1">
                    <Clock size={11} /> Arrived {new Date(entry.arrived_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                  {entry.reason && <span className="truncate max-w-[200px]">Reason: {entry.reason}</span>}
                </div>
              </div>

              {/* Doctor info or status */}
              <div className="flex items-center gap-2 flex-shrink-0">
                <StatusIcon status={entry.status} />

                {isDoctor && !isDone && (
                  <div className="flex gap-1.5">
                    {entry.status === 'waiting' && (
                      <button
                        onClick={() => handleCall(entry.id)}
                        className="btn-primary text-xs py-1.5 px-3"
                      >
                        Call In
                      </button>
                    )}
                    {entry.status === 'in-progress' && (
                      <>
                        <button
                          onClick={() => navigate(`/doctor/patient/${entry.patient_id}`)}
                          className="btn-secondary text-xs py-1.5 px-3"
                        >
                          View
                        </button>
                        <button
                          onClick={() => handleNext(entry.id)}
                          className="btn-success text-xs py-1.5 px-3"
                        >
                          Done <ChevronRight size={13} />
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
