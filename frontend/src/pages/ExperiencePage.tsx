import { ChatWidgetHint } from '../components/ChatWidgetHint'

const INTERNSHIPS = [
  {
    role: 'Web Developer Intern',
    company: 'TechNest Intern',
    summary:
      'Full-stack web development using the MERN stack (MongoDB, Express, React, Node.js).',
    stack: ['MongoDB', 'Express', 'React', 'Node.js'],
  },
  {
    role: 'Big Data Intern',
    company: 'Perseverance Technologies',
    summary:
      'Data-focused work using Python, FastAPI, and PostgreSQL, plus cloud data tooling.',
    stack: ['Python', 'FastAPI', 'PostgreSQL', 'Databricks', 'Data Factory'],
  },
] as const

export function ExperiencePage() {
  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Experience</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-600">
          Internships focused on full-stack web development and big data pipelines.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {INTERNSHIPS.map((job) => (
          <article
            key={`${job.company}-${job.role}`}
            className="rounded-3xl border border-zinc-200 bg-white p-6"
          >
            <div className="space-y-1">
              <h2 className="text-lg font-semibold tracking-tight text-zinc-900">
                {job.role}
              </h2>
              <div className="text-sm font-medium text-zinc-700">{job.company}</div>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-zinc-600">{job.summary}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {job.stack.map((tech) => (
                <span
                  key={tech}
                  className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs text-zinc-700"
                >
                  {tech}
                </span>
              ))}
            </div>
          </article>
        ))}
      </div>

      <ChatWidgetHint />
    </div>
  )
}
