import { NavLink, Outlet } from 'react-router-dom'
import { ChatWidget } from './chat/ChatWidget'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  [
    'text-sm transition-colors',
    isActive ? 'text-zinc-900' : 'text-zinc-500 hover:text-zinc-800',
  ].join(' ')

export function SiteLayout() {
  return (
    <div className="flex min-h-dvh flex-col bg-white text-zinc-900">
      <header className="sticky top-0 z-20 border-b border-zinc-200/60 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4">
          <NavLink to="/" className="text-sm font-semibold tracking-tight">
            Shane Sebastian
          </NavLink>
          <nav className="flex items-center gap-5">
            <NavLink to="/about" className={linkClass}>
              About
            </NavLink>
            <NavLink to="/projects" className={linkClass}>
              Projects
            </NavLink>
            <NavLink to="/experience" className={linkClass}>
              Experience
            </NavLink>
            <NavLink to="/contact" className={linkClass}>
              Contact
            </NavLink>
          </nav>
        </div>
      </header>

      <main className="mx-auto w-full max-w-5xl flex-1 px-5 py-10 pb-24">
        <Outlet />
      </main>

      <footer className="shrink-0 border-t border-zinc-200/60 py-4">
        <div className="mx-auto flex max-w-5xl flex-col gap-1 px-5 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div>© {new Date().getFullYear()} Shane Sebastian</div>
          <div className="text-zinc-400">
            Built with a minimalist React + FastAPI stack.
          </div>
        </div>
      </footer>

      <ChatWidget />
    </div>
  )
}

