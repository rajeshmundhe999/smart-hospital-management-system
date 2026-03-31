import { TrendingUp, TrendingDown, Minus } from 'lucide-react'

export default function StatCard({ title, value, subtitle, icon: Icon, color = 'blue', trend }) {
  const colorMap = {
    blue:    { bg: 'bg-blue-50',    icon: 'bg-blue-100 text-blue-600',   text: 'text-blue-600'   },
    emerald: { bg: 'bg-emerald-50', icon: 'bg-emerald-100 text-emerald-600', text: 'text-emerald-600' },
    amber:   { bg: 'bg-amber-50',   icon: 'bg-amber-100 text-amber-600', text: 'text-amber-600'   },
    red:     { bg: 'bg-red-50',     icon: 'bg-red-100 text-red-600',     text: 'text-red-600'     },
    purple:  { bg: 'bg-purple-50',  icon: 'bg-purple-100 text-purple-600', text: 'text-purple-600' },
    slate:   { bg: 'bg-slate-50',   icon: 'bg-slate-100 text-slate-600', text: 'text-slate-600'   },
  }

  const c = colorMap[color] || colorMap.blue

  return (
    <div className="card group cursor-default">
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="text-3xl font-bold text-slate-900 mt-2 tracking-tight">{value}</p>
          {subtitle && <p className="text-xs text-slate-400 mt-1">{subtitle}</p>}
          {trend !== undefined && (
            <div className={`flex items-center gap-1 mt-2 text-xs font-medium ${
              trend > 0 ? 'text-emerald-600' : trend < 0 ? 'text-red-500' : 'text-slate-400'
            }`}>
              {trend > 0 ? <TrendingUp size={13} /> : trend < 0 ? <TrendingDown size={13} /> : <Minus size={13} />}
              <span>{trend > 0 ? `+${trend}` : trend}% this week</span>
            </div>
          )}
        </div>
        {Icon && (
          <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${c.icon} transition-transform duration-200 group-hover:scale-110`}>
            <Icon size={22} />
          </div>
        )}
      </div>
    </div>
  )
}
