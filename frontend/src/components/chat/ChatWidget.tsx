import { useEffect, useMemo, useRef, useState } from 'react'
import { sendChat } from '../../lib/api'
import type { ChatMessage } from '../../lib/types'

const STORAGE_KEY = 'portfolio.chat.open'

const SUGGESTED_PROMPTS = [
  'What are Shane’s skills?',
  'Tell me about PixelLedger.',
  'Where did Shane intern?',
  "What's Shane's email?",
] as const

function readInitialOpen(): boolean {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) return true // default: open on first visit
    return raw === 'true'
  } catch {
    return true
  }
}

function persistOpen(open: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, String(open))
  } catch {
    // ignore
  }
}

function formatSourcesPreview(ids: string[]): string | null {
  const uniq = [...new Set(ids.filter(Boolean))]
  if (uniq.length === 0) return null
  const shown = uniq.slice(0, 4)
  const suffix = uniq.length > 4 ? ` +${uniq.length - 4} more` : ''
  return `Sources: ${shown.join(', ')}${suffix}`
}

export function ChatWidget() {
  const [open, setOpen] = useState<boolean>(() => readInitialOpen())
  const [pending, setPending] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>(() => [
    {
      role: 'assistant',
      content:
        "Hey—I’m Shane’s portfolio assistant. Ask about education, skills, internships, projects, or contact info.",
    },
  ])

  const scrollerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    persistOpen(open)
  }, [open])

  useEffect(() => {
    if (!open) return
    const el = scrollerRef.current
    if (!el) return
    el.scrollTop = el.scrollHeight
  }, [messages, open, pending])

  const canSend = useMemo(() => input.trim().length > 0 && !pending, [input, pending])

  async function runSend(text: string) {
    const trimmed = text.trim()
    if (!trimmed || pending) return

    setInput('')
    setPending(true)
    const next: ChatMessage[] = [...messages, { role: 'user', content: trimmed }]
    setMessages(next)
    try {
      const history = next.slice(-8).map((m) => ({ role: m.role, content: m.content }))
      const res = await sendChat(trimmed, history)
      const rawSources = res.sources ?? []
      setMessages([
        ...next,
        {
          role: 'assistant',
          content: res.answer,
          sources: rawSources.map((s) => ({ id: s.id, score: s.score })),
        },
      ])
    } catch (e: unknown) {
      const msg =
        e instanceof Error ? e.message : 'Sorry—something went wrong sending that.'
      setMessages((m) => [
        ...m,
        { role: 'assistant', content: `Something went wrong: ${msg}` },
      ])
    } finally {
      setPending(false)
    }
  }

  function onSend() {
    void runSend(input)
  }

  function fillSuggested(prompt: string) {
    setInput(prompt)
  }

  if (!open) {
    return (
      <div className="fixed bottom-5 right-5 z-50">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="group flex items-center gap-2 rounded-full border border-zinc-200 bg-white px-4 py-2 text-sm font-medium text-zinc-900 shadow-lg shadow-zinc-950/10 hover:bg-zinc-50"
          aria-expanded={false}
        >
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          Chat
          <span className="text-xs font-normal text-zinc-500 group-hover:text-zinc-600">
            (open)
          </span>
        </button>
      </div>
    )
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 w-[360px] max-w-[calc(100vw-2.5rem)]">
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-xl shadow-zinc-950/10">
        <div className="flex items-center justify-between gap-3 border-b border-zinc-200 bg-zinc-50 px-4 py-3">
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold">Portfolio assistant</div>
            <div className="truncate text-xs text-zinc-500">
              Answers from Shane’s portfolio notes (plus brief chat memory)
            </div>
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-700 hover:bg-zinc-100"
            aria-expanded
          >
            Minimize
          </button>
        </div>

        <div className="flex h-[420px] flex-col">
          <div
            ref={scrollerRef}
            className="flex-1 space-y-3 overflow-y-auto px-4 py-3"
            aria-live="polite"
          >
            {messages.map((m, idx) => {
              const sourceLine =
                m.role === 'assistant' && m.sources?.length
                  ? formatSourcesPreview(m.sources.map((s) => s.id ?? '').filter(Boolean))
                  : null
              return (
                <div key={idx} className={m.role === 'user' ? 'flex justify-end' : ''}>
                  <div
                    className={[
                      'max-w-[85%] rounded-2xl px-3 py-2 text-sm leading-relaxed',
                      m.role === 'user'
                        ? 'bg-zinc-900 text-white'
                        : 'bg-zinc-100 text-zinc-900',
                    ].join(' ')}
                  >
                    <div className="whitespace-pre-wrap">{m.content}</div>
                    {sourceLine ? (
                      <div className="mt-2 border-t border-zinc-200/70 pt-2 text-[11px] leading-snug text-zinc-500">
                        {sourceLine}
                      </div>
                    ) : null}
                  </div>
                </div>
              )
            })}
            {pending ? (
              <div className="max-w-[85%] rounded-2xl bg-zinc-100 px-3 py-2 text-sm text-zinc-700">
                <span className="inline-flex items-center gap-2">
                  <span
                    className="inline-block size-1.5 animate-pulse rounded-full bg-zinc-400"
                    aria-hidden
                  />
                  Thinking…
                </span>
              </div>
            ) : null}
          </div>

          <div className="border-t border-zinc-200 p-3">
            <div className="mb-2 flex flex-wrap gap-1.5">
              {SUGGESTED_PROMPTS.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => fillSuggested(p)}
                  className="rounded-full border border-zinc-200 bg-white px-2.5 py-1 text-[11px] text-zinc-700 hover:bg-zinc-50"
                >
                  {p}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' || e.shiftKey) return
                  if (e.nativeEvent.isComposing) return
                  e.preventDefault()
                  onSend()
                }}
                placeholder="Ask a question…"
                className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-zinc-900/10"
                aria-label="Chat message"
              />
              <button
                type="button"
                onClick={onSend}
                disabled={!canSend}
                className="h-10 shrink-0 rounded-xl bg-zinc-900 px-3 text-sm font-medium text-white disabled:opacity-40"
              >
                Send
              </button>
            </div>
            <div className="mt-2 text-[11px] text-zinc-500">
              Answers use retrieved portfolio snippets; if something isn’t in the notes, I’ll say so.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
