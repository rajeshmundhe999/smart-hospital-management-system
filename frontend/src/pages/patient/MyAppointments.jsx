import { useState, useEffect } from 'react'
import Layout from '../../components/Layout'
import AppointmentTable from '../../components/AppointmentTable'
import API from '../../api/client'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import { Calendar, Filter } from 'lucide-react'

const STATUS_FILTERS = ['all', 'scheduled', 'in-progress', 'completed', 'cancelled']

export default function MyAppointments() {
  const [appointments, setAppointments] = useState([])
  const [loading, setLoading]           = useState(true)
  const [filter, setFilter]             = useState('all')
  const navigate = useNavigate()

  const load = async () => {
    setLoading(true)
    try {
      const { data } = await API.get('/appointments')
      setAppointments(data.appointments)
    } catch { toast.error('Failed to load appointments') }
    finally { setLoading(false) }
  }

  useEffect(() => { load() }, [])

  const filtered = filter === 'all' ? appointments : appointments.filter((a) => a.status === filter)

  return (
    <Layout
      title="My Appointments"
      subtitle="View and manage all your bookings"
      actions={
        <button onClick={() => navigate('/patient/book')} className="btn-primary">
          <Calendar size={16} /> New Appointment
        </button>
      }
    >
      <div className="card">
        {/* Filter tabs */}
        <div className="flex items-center gap-2 mb-5 flex-wrap">
          <Filter size={15} className="text-slate-400" />
          {STATUS_FILTERS.map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium capitalize transition-all
                ${filter === s
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
            >
              {s === 'all' ? `All (${appointments.length})` : s}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="py-12 flex flex-col items-center gap-3 text-slate-400">
            <div className="w-8 h-8 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
            <p>Loading appointments...</p>
          </div>
        ) : (
          <AppointmentTable appointments={filtered} role="patient" onRefresh={load} />
        )}
      </div>
    </Layout>
  )
}
