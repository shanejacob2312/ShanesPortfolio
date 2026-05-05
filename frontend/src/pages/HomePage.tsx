import { Link } from 'react-router-dom'
import { usePortfolio } from '../lib/usePortfolio'

export function HomePage() {
  const { data } = usePortfolio()

  const title = data?.derived?.name ? `Hi, I’m ${data.derived.name}.` : 'Hi, I’m Shane.'
  const subtitle =
    data?.derived?.about ??
    'Aspiring software developer focused on clean, practical systems and modern web apps.'

  return (
    <div className="space-y-10">
      <section className="space-y-5">
        <h1 className="text-balance text-4xl font-semibold tracking-tight text-zinc-900 md:text-5xl">
          {title}
        </h1>
        <p className="text-pretty text-base leading-relaxed text-zinc-600">
          {subtitle}
        </p>
        <div className="flex flex-wrap gap-3">
          <Link
            to="/projects"
            className="rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white"
          >
            View projects
          </Link>
          <Link
            to="/about"
            className="rounded-xl border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-900 hover:bg-zinc-50"
          >
            About me
          </Link>
        </div>

        <div className="rounded-3xl border border-zinc-200 bg-gradient-to-b from-zinc-50 to-white p-6">
          <div className="space-y-4">
            <div className="text-sm font-semibold text-zinc-900">Highlights</div>
            <ul className="space-y-2 text-sm text-zinc-600">
              <li className="flex gap-2">
                <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-900" />
                Full-stack: Python + FastAPI + SQL + modern frontend
              </li>
              <li className="flex gap-2">
                <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-900" />
                Built projects with AI-driven workflows
              </li>
              <li className="flex gap-2">
                <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-900" />
                Ask the chat widget about skills, projects, experience
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section className="grid gap-6 md:grid-cols-3">
        <SectionCard to="/about" title="About">
          A quick snapshot of my background and what I care about.
        </SectionCard>
        <SectionCard to="/projects" title="Projects">
          Selected work, with concise outcomes.
        </SectionCard>
        <SectionCard to="/experience" title="Experience">
          Internships and hands-on roles.
        </SectionCard>
      </section>
    </div>
  )
}

function SectionCard({
  to,
  title,
  children,
}: {
  to: string
  title: string
  children: React.ReactNode
}) {
  return (
    <Link
      to={to}
      className="group block rounded-2xl border border-zinc-200 bg-white p-5 outline-none transition-colors hover:border-zinc-300 hover:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-offset-2"
    >
      <div className="text-sm font-semibold text-zinc-900">{title}</div>
      <div className="mt-2 text-sm leading-relaxed text-zinc-600">{children}</div>
    </Link>
  )
}

