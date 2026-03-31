import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Activity, Users } from 'lucide-react'
import Layout from '../../components/Layout'
import SymptomForm from '../../components/SymptomForm'
import API from '../../api/client'
import toast from 'react-hot-toast'

export default function SymptomEntry() {
  const { appointmentId } = useParams()
  const navigate = useNavigate()
  const [appointment, setAppointment] = useState(null)
  const [inQueue, setInQueue]         = useState(false)
  const [loading, setLoading]         = useState(true)
  const [scored, setScored]           = useState(false)

  useEffect(() => {
    Promise.all([
      API.get(`/appointments/${appointmentId}`),
      API.get('/queue'),
    ])
      .then(([aptRes, queueRes]) => {
        setAppointment(aptRes.data.appointment)
        const already = queueRes.data.queue.find(
          (q) => String(q.appointment_id) === String(appointmentId) && q.status !== 'done'
        )
        setInQueue(!!already)
      })
      .catch(() => toast.error('Failed to load appointment'))
      .finally(() => setLoading(false))
  }, [appointmentId])

  const handleJoinQueue = async () => {
    try {
      await API.post('/queue/join', { appointment_id: parseInt(appointmentId) })
      toast.success('✅ You have joined the queue!')
      setInQueue(true)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to join queue')
    }
  }

  const handleScoreReceived = (data) => {
    setScored(true)
  }

  if (loading) {
    return (
      <Layout title="Enter Symptoms">
        <div className="py-20 text-center text-slate-400">
          <div className="w-10 h-10 border-2 border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Loading...
        </div>
      </Layout>
    )
  }

  if (!appointment) {
    return (
      <Layout title="Appointment Not Found">
        <div className="text-center py-20 text-slate-400">
          <p>Appointment not found or access denied.</p>
          <button onClick={() => navigate('/patient/appointments')} className="btn-primary mt-4">
            Back to Appointments
          </button>
        </div>
      </Layout>
    )
  }

  return (
    <Layout
      title="Symptom Assessment"
      subtitle="AI-powered triage for your appointment"
      actions={
        <button onClick={() => navigate('/patient/appointments')} className="btn-secondary">
          <ArrowLeft size={16} /> Back
        </button>
      }
    >
      <div className="max-w-2xl mx-auto space-y-5">
        {/* Appointment summary */}
        <div className="card">
          <h3 className="font-semibold text-slate-700 mb-3 flex items-center gap-2">
            <Activity size={16} className="text-blue-500" /> Appointment Details
          </h3>
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              { label: 'Doctor',   value: appointment.doctor_name || '—' },
              { label: 'Date',     value: appointment.date },
              { label: 'Time',     value: appointment.time_slot },
              { label: 'Reason',   value: appointment.reason || '—' },
              { label: 'Status',   value: appointment.status },
            ].map(({ label, value }) => (
              <div key={label}>
                <span className="text-slate-400">{label}: </span>
                <span className="font-medium text-slate-700 capitalize">{value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Symptom form */}
        <div className="card">
          <h3 className="font-semibold text-slate-700 mb-4 flex items-center gap-2">
            <Activity size={16} className="text-blue-500" /> Describe Your Symptoms
          </h3>
          <SymptomForm appointmentId={parseInt(appointmentId)} onScoreReceived={handleScoreReceived} />
        </div>

        {/* Join queue */}
        <div className="card">
          <h3 className="font-semibold text-slate-700 mb-2 flex items-center gap-2">
            <Users size={16} className="text-blue-500" /> Join Patient Queue
          </h3>
          <p className="text-sm text-slate-500 mb-4">
            {scored
              ? 'Your symptoms have been scored. You can now join the queue — your priority is set automatically.'
              : 'Enter your symptoms above to get a priority score, then join the queue.'}
          </p>
          {inQueue ? (
            <div className="flex items-center gap-2 p-3 bg-emerald-50 rounded-xl border border-emerald-200">
              <span className="text-emerald-600 font-semibold text-sm">✅ You are in the queue!</span>
              <span className="text-emerald-500 text-xs">The doctor will call you shortly.</span>
            </div>
          ) : (
            <button
              onClick={handleJoinQueue}
              disabled={!scored && appointment.status !== 'scheduled'}
              className="btn-primary w-full justify-center py-3"
            >
              <Users size={18} /> Join Queue Now
            </button>
          )}
        </div>
      </div>
    </Layout>
  )
}
