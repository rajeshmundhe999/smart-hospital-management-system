import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, User, Calendar, Activity, FileText, Phone, MapPin, Heart } from 'lucide-react'
import Layout from '../../components/Layout'
import API from '../../api/client'
import toast from 'react-hot-toast'

function InfoRow({ icon: Icon, label, value }) {
  if (!value) return null
  return (
    <div className="flex items-start gap-3 py-2.5 border-b border-slate-50 last:border-0">
      <Icon size={15} className="text-blue-400 flex-shrink-0 mt-0.5" />
      <span className="text-xs text-slate-400 w-28 flex-shrink-0">{label}</span>
      <span className="text-sm font-medium text-slate-700">{value}</span>
    </div>
  )
}

export default function PatientDetails() {
  const { patientId } = useParams()
  const navigate = useNavigate()
  const [data, setData]     = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    API.get(`/patients/${patientId}`)
      .then(({ data }) => setData(data))
      .catch(() => toast.error('Failed to load patient details'))
      .finally(() => setLoading(false))
  }, [patientId])

  if (loading) {
    return (
      <Layout title="Patient Details">
        <div className="py-20 text-center text-slate-400">
          <div className="w-10 h-10 border-2 border-blue-400 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          Loading patient...
        </div>
      </Layout>
    )
  }

  if (!data) return (
    <Layout title="Patient Not Found">
      <div className="text-center py-20 text-slate-400">Patient not found.</div>
    </Layout>
  )

  const { patient, appointments, symptomsHistory, prescriptions } = data
  const latestSymptom = symptomsHistory?.[0]

  return (
    <Layout
      title={patient.name}
      subtitle="Patient medical record"
      actions={
        <button onClick={() => navigate(-1)} className="btn-secondary">
          <ArrowLeft size={16} /> Back
        </button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile */}
        <div className="space-y-5">
          <div className="card">
            <div className="flex items-center gap-4 mb-5">
              <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 font-bold text-xl">
                {patient.name.split(' ').map((n) => n[0]).join('').substring(0, 2)}
              </div>
              <div>
                <h3 className="font-bold text-slate-900">{patient.name}</h3>
                <p className="text-sm text-slate-500">Patient ID #{patient.id}</p>
              </div>
            </div>
            <InfoRow icon={User}     label="Gender"     value={patient.gender} />
            <InfoRow icon={Calendar} label="Date of Birth" value={patient.date_of_birth} />
            <InfoRow icon={Phone}    label="Phone"      value={patient.phone} />
            <InfoRow icon={MapPin}   label="Address"    value={patient.address} />
          </div>

          {/* Latest symptom score */}
          {latestSymptom && (
            <div className={`card border-2 ${
              latestSymptom.priority === 'high' ? 'border-red-200 bg-red-50' :
              latestSymptom.priority === 'medium' ? 'border-amber-200 bg-amber-50' :
              'border-emerald-200 bg-emerald-50'
            }`}>
              <h4 className="font-semibold text-slate-700 mb-3 flex items-center gap-2">
                <Activity size={15} /> Latest Triage Score
              </h4>
              <div className="flex items-center gap-4">
                <div className={`text-4xl font-bold ${
                  latestSymptom.priority === 'high' ? 'text-red-600' :
                  latestSymptom.priority === 'medium' ? 'text-amber-600' : 'text-emerald-600'
                }`}>
                  {latestSymptom.severity_score}
                </div>
                <div>
                  <p className="font-semibold capitalize">{latestSymptom.priority} Priority</p>
                  <p className="text-xs text-slate-500 mt-0.5">{latestSymptom.ai_reasoning}</p>
                </div>
              </div>
              <p className="text-xs text-slate-400 mt-3 border-t border-black/5 pt-2">
                "{latestSymptom.description}"
              </p>
            </div>
          )}
        </div>

        {/* Right columns */}
        <div className="lg:col-span-2 space-y-5">
          {/* Appointment history */}
          <div className="card">
            <div className="flex items-center justify-between mb-4">
              <h3 className="section-title mb-0">Appointment History</h3>
              {appointments.find((a) => a.status === 'in-progress') && (
                <button
                  onClick={() => navigate(`/doctor/prescription/${appointments.find((a) => a.status === 'in-progress').id}`)}
                  className="btn-primary text-sm py-1.5"
                >
                  <FileText size={14} /> Add Prescription
                </button>
              )}
            </div>
            {appointments.length === 0 ? (
              <p className="text-slate-400 text-sm">No appointments yet.</p>
            ) : (
              <div className="space-y-2">
                {appointments.map((apt) => (
                  <div key={apt.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-100 hover:bg-slate-50">
                    <div>
                      <p className="text-sm font-medium text-slate-800">{apt.date} at {apt.time_slot}</p>
                      <p className="text-xs text-slate-400">{apt.reason || '—'}</p>
                    </div>
                    <div className="text-right">
                      <span className={`text-xs font-medium capitalize px-2 py-0.5 rounded-full
                        ${apt.status === 'completed' ? 'bg-emerald-100 text-emerald-700' :
                          apt.status === 'in-progress' ? 'bg-amber-100 text-amber-700' :
                          apt.status === 'cancelled' ? 'bg-slate-100 text-slate-500' :
                          'bg-blue-100 text-blue-700'}`}>
                        {apt.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Prescriptions */}
          {prescriptions.length > 0 && (
            <div className="card">
              <h3 className="section-title">Prescriptions</h3>
              <div className="space-y-3">
                {prescriptions.map((pr) => (
                  <div key={pr.id} className="p-4 rounded-xl bg-slate-50 border border-slate-100">
                    <div className="flex justify-between items-start mb-2">
                      <p className="font-semibold text-slate-800">{pr.diagnosis || 'No diagnosis'}</p>
                      <p className="text-xs text-slate-400">{pr.appointment_date}</p>
                    </div>
                    {pr.medications && (
                      <div className="mb-2">
                        <p className="text-xs font-medium text-slate-500 mb-1">Medications:</p>
                        <p className="text-sm text-slate-700 whitespace-pre-line">{pr.medications}</p>
                      </div>
                    )}
                    {pr.notes && (
                      <p className="text-xs text-slate-500 italic border-t border-slate-100 pt-2 mt-2">{pr.notes}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
