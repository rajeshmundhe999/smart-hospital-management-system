import { useState, useEffect, useRef } from 'react'
import { RefreshCw, Info } from 'lucide-react'
import Layout from '../../components/Layout'
import QueueDisplay from '../../components/QueueDisplay'
import API from '../../api/client'
import toast from 'react-hot-toast'

export default function DoctorQueue() {
  const [queue, setQueue]         = useState([])
  const [loading, setLoading]     = useState(true)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const timerRef = useRef(null)

  const fetchQueue = async () => {
    try {
      const { data } = await API.get('/queue')
      setQueue(data.queue)
    } catch {
      toast.error('Failed to refresh queue')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchQueue()
  }, [])

  // Auto-refresh every 10 seconds
  useEffect(() => {
    if (autoRefresh) {
      timerRef.current = setInterval(fetchQueue, 10000)
    } else {
      clearInterval(timerRef.current)
    }
    return () => clearInterval(timerRef.current)
  }, [autoRefresh])

  const waiting   = queue.filter((q) => q.status === 'waiting')
  const inProgress = queue.filter((q) => q.status === 'in-progress')
  const done      = queue.filter((q) => q.status === 'done')

  const high   = queue.filter((q) => q.priority === 'high'   && q.status !== 'done').length
  const medium = queue.filter((q) => q.priority === 'medium' && q.status !== 'done').length
  const low    = queue.filter((q) => q.priority === 'low'    && q.status !== 'done').length

  return (
    <Layout
      title="Patient Queue"
      subtitle="Smart-sorted by AI severity score"
      actions={
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-sm text-slate-500 cursor-pointer">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
              className="w-4 h-4 accent-blue-600 rounded"
            />
            Auto-refresh (10s)
          </label>
          <button onClick={fetchQueue} className="btn-secondary">
            <RefreshCw size={15} /> Refresh
          </button>
        </div>
      }
    >
      {/* Priority summary */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 mb-6">
        {[
          { label: 'Waiting',     val: waiting.length,    cls: 'bg-blue-50  text-blue-700  border-blue-100'   },
          { label: 'In Progress', val: inProgress.length, cls: 'bg-amber-50 text-amber-700 border-amber-100'  },
          { label: 'Completed',   val: done.length,       cls: 'bg-slate-50 text-slate-600 border-slate-100'  },
          { label: '🔴 Urgent',   val: high,              cls: 'bg-red-50   text-red-700   border-red-100'    },
          { label: '🟡 Medium',   val: medium,            cls: 'bg-amber-50 text-amber-600 border-amber-100'  },
          { label: '🟢 Low',      val: low,               cls: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
        ].map(({ label, val, cls }) => (
          <div key={label} className={`rounded-xl border p-3 text-center ${cls}`}>
            <p className="text-2xl font-bold">{val}</p>
            <p className="text-xs font-medium mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Queue algorithm info */}
      <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 mb-5 flex items-start gap-3">
        <Info size={16} className="text-blue-500 flex-shrink-0 mt-0.5" />
        <div className="text-sm text-blue-700">
          <span className="font-semibold">Smart Queue Algorithm: </span>
          Patients are sorted by AI severity score (higher = more urgent). Within a ±20 score band, FIFO applies.
          High: 71–100 · Medium: 31–70 · Low: 0–30
        </div>
      </div>

      {/* Queue list */}
      <div className="card">
        <h3 className="section-title">All Patients in Queue</h3>
        {loading ? (
          <div className="py-12 text-center text-slate-400">
            <div className="w-8 h-8 border-2 border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            Loading queue...
          </div>
        ) : (
          <QueueDisplay queue={queue} isDoctor onRefresh={fetchQueue} />
        )}
      </div>
    </Layout>
  )
}
