import { ChatWidgetHint } from '../components/ChatWidgetHint'

export function ProjectsPage() {
  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Projects</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-600">
          Two focused builds—one security-oriented, one AI-powered.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <ProjectCard
          title="PixelLedger"
          tagline="Decentralized watermarking + blockchain security"
          description="PixelLedger is a decentralized zero watermarking algorithm that implements blockchain for added security."
          bullets={[
            'Decentralized design to improve trust and integrity.',
            'Blockchain-backed security layer for stronger protection.',
          ]}
        />

        <ProjectCard
          title="CareerSphere"
          tagline="AI resume builder with grading + improvements"
          description="CareerSphere is an AI-driven resume builder that builds a resume for you, grades it, and recommends concrete improvements—including skills and certifications—to strengthen the final output."
          bullets={[
            'Generates a resume draft quickly from your inputs.',
            'Grades your resume and highlights what to improve next.',
            'Suggests relevant skills and certifications to level up.',
          ]}
        />
      </div>

      <ChatWidgetHint />
    </div>
  )
}

function ProjectCard({
  title,
  tagline,
  description,
  bullets,
}: {
  title: string
  tagline: string
  description: string
  bullets: string[]
}) {
  return (
    <article className="rounded-3xl border border-zinc-200 bg-white p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold tracking-tight text-zinc-900">
            {title}
          </h2>
          <div className="mt-1 text-xs text-zinc-500">{tagline}</div>
        </div>
        <div className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-[11px] text-zinc-700">
          Featured
        </div>
      </div>

      <p className="mt-4 text-sm leading-relaxed text-zinc-600">{description}</p>

      <ul className="mt-4 space-y-2 text-sm text-zinc-600">
        {bullets.map((b) => (
          <li key={b} className="flex gap-2">
            <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-zinc-900" />
            <span>{b}</span>
          </li>
        ))}
      </ul>
    </article>
  )
}

