import { ChatWidgetHint } from '../components/ChatWidgetHint'

const CONTACT_LINKS = [
  {
    label: 'GitHub',
    href: 'https://github.com/shanejacob2312',
    display: 'github.com/shanejacob2312',
  },
  {
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/shane-jacob-sebastian',
    display: 'linkedin.com/in/shane-jacob-sebastian',
  },
  {
    label: 'Email',
    href: 'mailto:shanejacob2312@gmail.com',
    display: 'shanejacob2312@gmail.com',
  },
] as const

export function ContactPage() {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Contact</h1>
      </div>

      <ul className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-white">
        {CONTACT_LINKS.map(({ label, href, display }) => (
          <li key={label}>
            <a
              href={href}
              {...(href.startsWith('mailto:')
                ? {}
                : { target: '_blank', rel: 'noopener noreferrer' })}
              className="flex flex-col gap-0.5 px-6 py-4 outline-none transition-colors first:rounded-t-2xl last:rounded-b-2xl hover:bg-zinc-50 focus-visible:z-10 focus-visible:bg-zinc-50 focus-visible:ring-2 focus-visible:ring-zinc-900 focus-visible:ring-inset sm:flex-row sm:items-center sm:justify-between sm:gap-4"
            >
              <span className="text-sm font-semibold text-zinc-900">{label}</span>
              <span className="text-sm text-zinc-600 underline decoration-zinc-300 underline-offset-2">
                {display}
              </span>
            </a>
          </li>
        ))}
      </ul>

      <ChatWidgetHint />
    </div>
  )
}
