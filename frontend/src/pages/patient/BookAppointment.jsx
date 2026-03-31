import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Calendar, Clock, Stethoscope, Loader2, CheckCircle } from 'lucide-react'
import Layout from '../../components/Layout'
import API from '../../api/client'
import toast from 'react-hot-toast'

const TIME_SLOTS = [
  '09:00 AM','09:30 AM','10:00 AM','10:30 AM','11:00 AM','11:30 AM',
  '12:00 PM','02:00 PM','02:30 PM','03:00 PM','03:30 PM','04:00 PM','04:30 PM',
]

export default function BookAppointment() {
  const navigate = useNavigate()
  const [doctors, setDoctors]       = useState([])
  const [form, setForm]             = useState({ doctor_id: '', date: '', time_slot: '', reason: '' })
  const [loading, setLoading]       = useState(false)
  const [loadingDocs, setLoadingDocs] = useState(true)
  const [booked, setBooked]         = useState(null)

  useEffect(() => {
    API.get('/admin/doctors')
      .then(({ data }) => setDoctors(data.doctors.filter((d) => d.is_available && d.is_active)))
      .catch(() => toast.error('Could not load doctors'))
      .finally(() => setLoadingDocs(false))
  }, [])

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value })

  const selectedDoctor = doctors.find((d) => String(d.id) === String(form.doctor_id))

  // Min date = today
  const today = new Date().toISOString().split('T')[0]

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.doctor_id || !form.date || !form.time_slot) {
      toast.error('Please fill all required fields')
      return
    }
    setLoading(true)
    try {
      const { data } = await API.post('/appointments', {
        doctor_id: parseInt(form.doctor_id),
        date: form.date,
        time_slot: form.time_slot,
        reason: form.reason,
      })
      setBooked(data.appointment)
      toast.success('Appointment booked successfully!')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to book appointment')
    } finally {
      setLoading(false)
    }
  }

  if (booked) {
    return (
      <Layout title="Appointment Booked!" subtitle="Your appointment has been confirmed">
        <div className="max-w-lg mx-auto">
          <div className="card text-center animate-slide-up">
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle size={32} className="text-emerald-500" />
            </div>
            <h2 className="text-xl font-bold text-slate-900 mb-1">Booking Confirmed!</h2>
            <p className="text-slate-500 mb-6">Your appointment has been scheduled.</p>

            <div className="bg-slate-50 rounded-xl p-4 text-left space-y-3 mb-6">
              {[
                { label: 'Doctor',    value: booked.doctor_name },
                { label: 'Date',      value: booked.date },
                { label: 'Time',      value: booked.time_slot },
                { label: 'Reason',    value: booked.reason || '—' },
                { label: 'Status',    value: 'Scheduled' },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between text-sm">
                  <span className="text-slate-500">{label}</span>
                  <span className="font-medium text-slate-800">{value}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => navigate(`/patient/symptoms/${booked.id}`)}
                className="btn-primary justify-center"
              >
                Enter Symptoms
              </button>
              <button onClick={() => navigate('/patient/appointments')} className="btn-secondary justify-center">
                My Appointments
              </button>
            </div>
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout title="Book Appointment" subtitle="Schedule a visit with one of our doctors">
      <div className="max-w-2xl mx-auto">
        <div className="card">
          {loadingDocs ? (
            <div className="py-12 text-center text-slate-400">
              <div className="w-8 h-8 border-2 border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
              Loading available doctors...
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {/* Doctor selection */}
              <div>
                <label className="label">Select Doctor <span className="text-red-500">*</span></label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {doctors.map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => setForm({ ...form, doctor_id: String(doc.id) })}
                      className={`p-4 rounded-xl border-2 text-left transition-all
                        ${String(form.doctor_id) === String(doc.id)
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-slate-200 hover:border-blue-200'
                        }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-sm">
                          {doc.name.split(' ').map((n) => n[0]).join('').substring(0, 2)}
                        </div>
                        <div>
                          <p className="font-semibold text-slate-800 text-sm">{doc.name}</p>
                          <p className="text-xs text-slate-500">{doc.specialization}</p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
                {!doctors.length && (
                  <p className="text-slate-400 text-sm mt-2">No available doctors at the moment.</p>
                )}
              </div>

              {/* Date */}
              <div>
                <label className="label">
                  <Calendar size={14} className="inline mr-1" />
                  Appointment Date <span className="text-red-500">*</span>
                </label>
                <input
                  id="apt-date"
                  type="date"
                  className="input-field"
                  value={form.date}
                  onChange={set('date')}
                  min={today}
                  required
                />
              </div>

              {/* Time slot */}
              <div>
                <label className="label">
                  <Clock size={14} className="inline mr-1" />
                  Time Slot <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                  {TIME_SLOTS.map((slot) => (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => setForm({ ...form, time_slot: slot })}
                      className={`py-2 px-3 rounded-lg border text-xs font-medium transition-all
                        ${form.time_slot === slot
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'border-slate-200 text-slate-600 hover:border-blue-300 hover:bg-blue-50'
                        }`}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reason */}
              <div>
                <label className="label">Reason for Visit</label>
                <textarea
                  id="reason"
                  className="input-field resize-none"
                  rows={3}
                  value={form.reason}
                  onChange={set('reason')}
                  placeholder="Briefly describe the reason for your appointment..."
                />
              </div>

              <button
                type="submit"
                id="book-btn"
                disabled={loading || !form.doctor_id || !form.date || !form.time_slot}
                className="btn-primary w-full justify-center py-3"
              >
                {loading ? <Loader2 size={18} className="animate-spin" /> : <Calendar size={18} />}
                {loading ? 'Booking...' : 'Confirm Booking'}
              </button>
            </form>
          )}
        </div>
      </div>
    </Layout>
  )
}
