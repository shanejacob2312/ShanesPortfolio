import { ChatWidgetHint } from '../components/ChatWidgetHint'

const TECH_STACK = [
  'Python',
  'HTML',
  'CSS',
  'JavaScript',
  'PostgreSQL',
  'MySQL',
  'Data Factory',
  'Databricks',
] as const

export function AboutPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">About</h1>
      </div>

      <div className="space-y-4 max-w-2xl text-sm leading-relaxed text-zinc-600">
        <p>
          My name is{' '}
          <span className="font-medium text-zinc-800">Shane Sebastian</span>. I earned my Bachelor's in
          Computer Science and Engineering degree from{' '}
          <span className="font-medium text-zinc-800">
            Saintgits College of Engineering
          </span>
          .
        </p>
        <p>
          I&apos;m an aspiring software developer and have completed{' '}
          <span className="font-medium text-zinc-800">two internships</span> so far: full-stack
          web development and a big data role: outlined on the{' '}
          <span className="font-medium text-zinc-800">Experience</span> page.
        </p>
        <p>
          My tech stack spans backend scripting and APIs, the core web triad, relational
          databases, and cloud data tooling:{' '}
          <span className="font-medium text-zinc-800">Python</span> for services and data work;{' '}
          <span className="font-medium text-zinc-800">HTML</span>,{' '}
          <span className="font-medium text-zinc-800">CSS</span>, and{' '}
          <span className="font-medium text-zinc-800">JavaScript</span> for interfaces;{' '}
          <span className="font-medium text-zinc-800">PostgreSQL</span> and{' '}
          <span className="font-medium text-zinc-800">MySQL</span> for structured storage; plus{' '}
          <span className="font-medium text-zinc-800">Data Factory</span> and{' '}
          <span className="font-medium text-zinc-800">Databricks</span> for pipelines and
          analytics workloads.
        </p>
      </div>

      <section className="rounded-2xl border border-zinc-200 bg-white p-6">
        <div className="text-sm font-semibold text-zinc-900">Tech stack</div>
        <div className="mt-4 flex flex-wrap gap-2">
          {TECH_STACK.map((s) => (
            <span
              key={s}
              className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs text-zinc-700"
            >
              {s}
            </span>
          ))}
        </div>
      </section>

      <ChatWidgetHint />
    </div>
  )
}
