import { parseChatAction } from '../../lib/chatActions'
import { supabase } from '../../lib/supabase'
import type { BotMessage, ChatOption } from './chatTypes'

const customEnvUrl = import.meta.env.VITE_CHAT_API_URL
const supabaseEnvUrl = import.meta.env.VITE_SUPABASE_URL
const customChatApiUrl = typeof customEnvUrl === 'string' ? customEnvUrl.trim() : ''
const supabaseUrl = typeof supabaseEnvUrl === 'string' ? supabaseEnvUrl.replace(/\/+$/, '') : ''

export const chatApiUrl =
  customChatApiUrl || (supabaseUrl ? `${supabaseUrl}/functions/v1/foundry-chat` : '')
export const isChatConfigured = Boolean(chatApiUrl)

type ChatRequest = {
  message: string
  conversationId: string | null
  signal?: AbortSignal
}

export type ChatResponse = {
  message: BotMessage | null
  conversationId: string | null
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object') return null
  return value as Record<string, unknown>
}

function normalizeOptions(value: unknown): ChatOption[] | undefined {
  if (!Array.isArray(value)) return undefined
  const options = value
    .filter((item): item is ChatOption => {
      const option = asRecord(item)
      if (!option) return false
      return (
        typeof option.id === 'string' &&
        option.id.trim() !== '' &&
        typeof option.label === 'string' &&
        option.label.trim() !== ''
      )
    })
    .slice(0, 8)
    .map((option) => ({ id: option.id.trim(), label: option.label.trim() }))
  return options.length ? options : undefined
}

export function extractBotMessage(data: unknown): BotMessage | null {
  if (typeof data === 'string') {
    const text = data.trim()
    return text ? { text, multiple: false } : null
  }
  const record = asRecord(data)
  if (!record) return null

  for (const key of ['reply', 'answer', 'message', 'text', 'output', 'content']) {
    const value = record[key]
    if (typeof value === 'string' && value.trim()) {
      return {
        text: value.trim(),
        options: normalizeOptions(record.options),
        multiple: record.multiple === true,
        action: parseChatAction(record.action) ?? undefined,
      }
    }
  }
  return null
}

export function extractConversationId(data: unknown): string | null {
  const record = asRecord(data)
  if (!record) return null
  const value =
    record.conversationId ?? record.conversation_id ?? record.sessionId ?? record.session_id
  return typeof value === 'string' && value.trim() ? value : null
}

function errorDetail(data: unknown, status: number): string {
  const record = asRecord(data)
  const error = record?.error
  if (typeof error === 'string' && error.trim()) return error
  return `HTTP ${status}`
}

async function buildHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (customChatApiUrl || !supabase) return headers

  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
  if (typeof anonKey === 'string' && anonKey) headers.apikey = anonKey

  const { data } = await supabase.auth.getSession()
  if (data.session?.access_token) {
    headers.Authorization = `Bearer ${data.session.access_token}`
  }
  return headers
}

async function postChatMessage({ message, conversationId, signal }: ChatRequest): Promise<unknown> {
  const headers = await buildHeaders()
  const response = await fetch(chatApiUrl, {
    method: 'POST',
    headers,
    body: JSON.stringify({ message, conversationId }),
    signal,
  })
  if (!response.ok) {
    const errorData: unknown = await response.json().catch(() => null)
    throw new Error(errorDetail(errorData, response.status))
  }
  return response.json()
}

export async function requestChatMessage(params: ChatRequest): Promise<ChatResponse> {
  const data = await postChatMessage(params)
  return {
    message: extractBotMessage(data),
    conversationId: extractConversationId(data),
  }
}
