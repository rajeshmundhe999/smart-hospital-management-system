import Sidebar from './Sidebar'

export default function Layout({ children, title, subtitle, actions }) {
  return (
    <div className="flex min-h-screen bg-slate-50">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="bg-white border-b border-slate-100 px-8 py-4 flex items-center justify-between sticky top-0 z-10 shadow-sm">
          <div>
            {title && <h2 className="text-xl font-bold text-slate-900">{title}</h2>}
            {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
          </div>
          {actions && <div className="flex items-center gap-3">{actions}</div>}
        </header>

        {/* Page content */}
        <main className="flex-1 px-8 py-6 animate-fade-in">
          {children}
        </main>

        {/* Footer */}
        <footer className="px-8 py-3 border-t border-slate-100 text-xs text-slate-400 text-center">
          MediCare Pro — Smart Hospital Management System © 2026
        </footer>
      </div>
    </div>
  )
}
