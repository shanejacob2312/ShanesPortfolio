export type PortfolioItem = {
  id: string
  text: string
  metadata?: {
    type?: string
    [key: string]: unknown
  }
}

export type PortfolioDataResponse = {
  items: PortfolioItem[]
  derived: {
    name?: string
    about?: string
    skills?: string[]
    experience?: string
    projects?: Array<{ id: string; text: string }>
  }
}

export type ChatSourceRef = {
  id?: string
  score: number
}

export type ChatMessage = {
  role: 'assistant' | 'user'
  content: string
  sources?: ChatSourceRef[]
}

export type ChatResponse = {
  answer: string
  sources: Array<{ id: string; text: string; score: number }>
}

