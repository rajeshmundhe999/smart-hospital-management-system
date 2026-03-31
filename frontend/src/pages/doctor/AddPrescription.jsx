import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, FileText, Loader2, CheckCircle } from 'lucide-react'
import Layout from '../../components/Layout'
import API from '../../api/client'
import toast from 'react-hot-toast'

export default function AddPrescription() {
  const { appointmentId } = useParams()
  const navigate = useNavigate()
  const [appointment, setAppointment] = useState(null)
  const [loading, setLoading]         = useState(true)
  const [saving, setSaving]           = useState(false)
  const [done, setDone]               = useState(false)
  const [form, setForm] = useState({ diagnosis: '', medications: '', notes: '' })

  useEffect(() => {
    API.get(`/appointments/${appointmentId}`)
      .then(({ data }) => setAppointment(data.appointment))
      .catch(() => toast.error('Failed to load appointment'))
      .finally(() => setLoading(false))
  }, [appointmentId])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.diagnosis && !form.medications) {
      toast.error('Please enter at least a diagnosis or medication.')
      return
    }
    setSaving(true)
    try {
      await API.post(`/patients/${appointment.patient_id}/prescription`, {
        appointment_id: parseInt(appointmentId),
        ...form,
      })
      toast.success('Prescription saved and appointment completed!')
      setDone(true)
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to save prescription')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <Layout title="Add Prescription">
        <div className="py-20 text-center text-slate-400">
          <div className="w-10 h-10 border-2 border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Loading...
        </div>
      </Layout>
    )
  }

  if (done) {
    return (
      <Layout title="Prescription Saved">
        <div className="max-w-md mx-auto text-center">
          <div className="card animate-slide-up">
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle size={32} className="text-emerald-500" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-2">Prescription Saved!</h2>
            <p className="text-slate-500 mb-6">Appointment has been marked as completed.</p>
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => navigate(`/doctor/patient/${appointment.patient_id}`)} className="btn-secondary justify-center">
                Patient Record
              </button>
              <button onClick={() => navigate('/doctor/queue')} className="btn-primary justify-center">
                Back to Queue
              </button>
            </div>
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout
      title="Add Prescription"
      subtitle={`For: ${appointment?.patient_name}`}
      actions={
        <button onClick={() => navigate(-1)} className="btn-secondary">
          <ArrowLeft size={16} /> Back
        </button>
      }
    >
      <div className="max-w-2xl mx-auto">
        {/* Appointment summary */}
        {appointment && (
          <div className="card mb-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              {[
                { label: 'Patient',    value: appointment.patient_name },
                { label: 'Date',       value: appointment.date },
                { label: 'Time',       value: appointment.time_slot },
                { label: 'Symptom Priority', value: appointment.symptom_priority || '—' },
              ].map(({ label, value }) => (
                <div key={label}>
                  <p className="text-xs text-slate-400">{label}</p>
                  <p className="font-semibold text-slate-800 capitalize mt-0.5">{value}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="card">
          <h3 className="section-title flex items-center gap-2">
            <FileText size={18} className="text-blue-500" /> Prescription Details
          </h3>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="label">Diagnosis</label>
              <input
                id="diagnosis"
                type="text"
                className="input-field"
                placeholder="e.g., Acute viral pharyngitis"
                value={form.diagnosis}
                onChange={set('diagnosis')}
              />
            </div>

            <div>
              <label className="label">Medications</label>
              <textarea
                id="medications"
                className="input-field resize-none"
                rows={5}
                placeholder={"e.g.,\nAmoxicillin 500mg — 3x daily for 7 days\nParacetamol 500mg — as needed for fever/pain"}
                value={form.medications}
                onChange={set('medications')}
              />
              <p className="text-xs text-slate-400 mt-1">One medication per line</p>
            </div>

            <div>
              <label className="label">Doctor's Notes</label>
              <textarea
                id="notes"
                className="input-field resize-none"
                rows={3}
                placeholder="Follow-up instructions, dietary advice, etc."
                value={form.notes}
                onChange={set('notes')}
              />
            </div>

            <button
              type="submit"
              id="save-prescription-btn"
              disabled={saving}
              className="btn-primary w-full justify-center py-3"
            >
              {saving ? <Loader2 size={18} className="animate-spin" /> : <FileText size={18} />}
              {saving ? 'Saving...' : 'Save Prescription & Complete'}
            </button>
          </form>
        </div>
      </div>
    </Layout>
  )
}
