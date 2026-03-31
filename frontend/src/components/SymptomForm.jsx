import { useState } from 'react'
import { Brain, AlertTriangle, CheckCircle, Clock, Loader2 } from 'lucide-react'
import API from '../api/client'
import toast from 'react-hot-toast'

function ScoreRing({ score, priority }) {
  const radius = 40
  const circ = 2 * Math.PI * radius
  const offset = circ - (score / 100) * circ

  const colors = { high: '#ef4444', medium: '#f59e0b', low: '#22c55e' }
  const color = colors[priority] || '#22c55e'

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="100" height="100" className="-rotate-90">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="#e2e8f0" strokeWidth="10" />
        <circle
          cx="50" cy="50" r={radius} fill="none" stroke={color} strokeWidth="10"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1.2s ease-out' }}
        />
      </svg>
      <div className="absolute text-center">
        <span className="text-2xl font-bold text-slate-800">{score}</span>
        <span className="block text-xs text-slate-400">/100</span>
      </div>
    </div>
  )
}

const EXAMPLE_SYMPTOMS = [
  'I have severe chest pain radiating to my left arm and difficulty breathing',
  'High fever of 102°F, persistent cough, and body aches for 3 days',
  'Mild headache and slight runny nose since this morning',
  'Sharp abdominal pain that started 2 hours ago, feeling nauseous',
]

export default function SymptomForm({ appointmentId, onScoreReceived }) {
  const [symptoms, setSymptoms] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)

  const handleScore = async (e) => {
    e.preventDefault()
    if (!symptoms.trim() || symptoms.trim().length < 10) {
      toast.error('Please describe your symptoms in more detail (at least 10 characters)')
      return
    }

    setLoading(true)
    try {
      const { data } = await API.post('/symptom-score', {
        symptoms: symptoms.trim(),
        appointment_id: appointmentId,
      })
      setResult(data)
      onScoreReceived?.(data)
      toast.success('Symptoms analyzed successfully!')
    } catch (err) {
      toast.error(err.response?.data?.error || 'Failed to analyze symptoms. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const priorityConfig = {
    high:   { icon: AlertTriangle, bgClass: 'bg-red-50 border-red-200',   textClass: 'text-red-700',   label: 'High Priority — Urgent' },
    medium: { icon: Clock,         bgClass: 'bg-amber-50 border-amber-200', textClass: 'text-amber-700', label: 'Medium Priority — See Today' },
    low:    { icon: CheckCircle,   bgClass: 'bg-emerald-50 border-emerald-200', textClass: 'text-emerald-700', label: 'Low Priority — Non-Urgent' },
  }

  const cfg = result ? priorityConfig[result.priority] : null

  return (
    <div className="space-y-6">
      <form onSubmit={handleScore} className="space-y-4">
        <div>
          <label className="label">Describe Your Symptoms <span className="text-red-500">*</span></label>
          <textarea
            className="input-field resize-none"
            rows={5}
            value={symptoms}
            onChange={(e) => setSymptoms(e.target.value)}
            placeholder="Describe what you're experiencing in detail — location, severity, duration, etc. (e.g., 'I have severe chest pain radiating to my left arm, started 2 hours ago...')"
            disabled={loading}
          />
          <p className="text-xs text-slate-400 mt-1.5 flex items-center gap-1">
            <Brain size={12} /> AI will analyze your symptoms and assign a severity score
          </p>
        </div>

        {/* Example prompts */}
        <div>
          <p className="text-xs text-slate-400 mb-2">Quick examples:</p>
          <div className="flex flex-wrap gap-2">
            {EXAMPLE_SYMPTOMS.map((ex, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setSymptoms(ex)}
                className="text-xs px-3 py-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-blue-50 hover:text-blue-600 transition-colors border border-slate-200"
              >
                {ex.substring(0, 40)}...
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={loading || !symptoms.trim()}
          className="btn-primary w-full justify-center py-3"
        >
          {loading ? (
            <>
              <Loader2 size={18} className="animate-spin" />
              Analyzing with AI...
            </>
          ) : (
            <>
              <Brain size={18} />
              Analyze Symptoms
            </>
          )}
        </button>
      </form>

      {/* Result */}
      {result && (
        <div className={`animate-slide-up rounded-xl border p-5 ${cfg?.bgClass}`}>
          <div className="flex items-start gap-5">
            <ScoreRing score={result.score} priority={result.priority} />
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <span className={`font-bold text-lg ${cfg?.textClass}`}>{cfg?.label}</span>
                <span className="text-xs bg-white/60 px-2 py-0.5 rounded-full text-slate-500 border">
                  via {result.source === 'gemini' ? '🤖 Gemini AI' : '🔤 Keyword Analysis'}
                </span>
              </div>
              <p className={`text-sm ${cfg?.textClass} mb-3`}>{result.reasoning}</p>
              <div className={`text-sm font-medium p-3 rounded-lg bg-white/60 ${cfg?.textClass}`}>
                {result.notification}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
