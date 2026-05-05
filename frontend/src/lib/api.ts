import type { ChatResponse, PortfolioDataResponse } from './types'

export async function fetchPortfolio(): Promise<PortfolioDataResponse> {
  const res = await fetch('/api/portfolio')
  if (!res.ok) throw new Error(`Failed to load portfolio (${res.status})`)
  return (await res.json()) as PortfolioDataResponse
}

export async function sendChat(
  message: string,
  history: Array<{ role: 'assistant' | 'user'; content: string }> = [],
): Promise<ChatResponse> {
  const res = await fetch('/api/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, history }),
  })
  if (!res.ok) {
    let detail = ''
    try {
      detail = (await res.json())?.detail ?? ''
    } catch {
      // ignore
    }
    throw new Error(detail || `Chat failed (${res.status})`)
  }
  return (await res.json()) as ChatResponse
}
