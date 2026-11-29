import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import {
  Bot,
  ChevronDown,
  ExternalLink,
  LoaderCircle,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react'
import { parseChatAction, type ChatAction } from '../lib/chatActions'
import { supabase } from '../lib/supabase'

type ChatOption = {
  id: string
  label: string
}

type ChatMessage = {
  id: number
  role: 'assistant' | 'user'
  text: string
  options?: ChatOption[]
  multiple?: boolean
  answered?: boolean
}

type BotMessage = {
  text: string
  options?: ChatOption[]
  multiple: boolean
  action?: ChatAction
}

type ChatWidgetProps = {
  popout?: boolean
  initialConversationId?: string | null
  onAction?: (action: ChatAction) => void
}

type DragState = {
  offsetX: number
  offsetY: number
  moved: boolean
}

const BUBBLE_SIZE = 56

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

const customChatApiUrl = import.meta.env.VITE_CHAT_API_URL?.trim()
const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.replace(/\/+$/, '')
const chatApiUrl =
  customChatApiUrl || (supabaseUrl ? `${supabaseUrl}/functions/v1/foundry-chat` : '')

const GREETING = "Hola. Soy Fátima, guía del panel D'Lu Admin. ¿En qué puedo ayudarte hoy?"

function normalizeOptions(value: unknown): ChatOption[] | undefined {
  if (!Array.isArray(value)) return undefined
  const options = value
    .filter((item): item is ChatOption => {
      if (!item || typeof item !== 'object') return false
      const option = item as Record<string, unknown>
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

function extractBotMessage(data: unknown): BotMessage | null {
  if (typeof data === 'string') {
    const text = data.trim()
    return text ? { text, multiple: false } : null
  }
  if (!data || typeof data !== 'object') return null
  const record = data as Record<string, unknown>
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

function extractConversationId(data: unknown): string | null {
  if (!data || typeof data !== 'object') return null
  const record = data as Record<string, unknown>
  const value =
    record.conversationId ?? record.conversation_id ?? record.sessionId ?? record.session_id
  return typeof value === 'string' && value.trim() ? value : null
}

export function ChatWidget({
  popout = false,
  initialConversationId = null,
  onAction,
}: ChatWidgetProps) {
  const [open, setOpen] = useState(popout)
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 1, role: 'assistant', text: GREETING },
  ])
  const [selections, setSelections] = useState<Record<number, string[]>>({})
  const conversationId = useRef<string | null>(initialConversationId)
  const nextId = useRef(2)
  const listRef = useRef<HTMLDivElement>(null)
  const [position, setPosition] = useState(() => ({
    x: 20,
    y: Math.max(8, window.innerHeight - 20 - BUBBLE_SIZE),
  }))
  const dragState = useRef<DragState | null>(null)
  const suppressClick = useRef(false)

  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages, loading, open])

  useEffect(() => {
    function handleResize() {
      setPosition((current) => ({
        x: clamp(current.x, 8, window.innerWidth - BUBBLE_SIZE - 8),
        y: clamp(current.y, 8, window.innerHeight - BUBBLE_SIZE - 8),
      }))
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  async function sendMessage(text: string) {
    const question = text.trim()
    if (!question || !chatApiUrl || loading) return

    setMessages((current) => [...current, { id: nextId.current++, role: 'user', text: question }])
    setInput('')
    setLoading(true)

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' }
      if (!customChatApiUrl && supabase) {
        const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
        const { data } = await supabase.auth.getSession()
        if (anonKey) headers.apikey = anonKey
        if (data.session?.access_token) headers.Authorization = `Bearer ${data.session.access_token}`
      }
      const response = await fetch(chatApiUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({ message: question, conversationId: conversationId.current }),
      })
      if (!response.ok) {
        const errorData: unknown = await response.json().catch(() => null)
        const detail =
          errorData &&
          typeof errorData === 'object' &&
          typeof (errorData as Record<string, unknown>).error === 'string'
            ? (errorData as Record<string, unknown>).error
            : `HTTP ${response.status}`
        throw new Error(String(detail))
      }
      const data: unknown = await response.json()
      const answer: BotMessage = extractBotMessage(data) ?? {
        text: 'No recibí una respuesta del asistente. Intenta de nuevo.',
        multiple: false,
      }
      const nextConversation = extractConversationId(data)
      if (nextConversation) conversationId.current = nextConversation
      setMessages((current) => [
        ...current,
        {
          id: nextId.current++,
          role: 'assistant',
          text: answer.text,
          options: answer.options,
          multiple: answer.multiple,
        },
      ])
      if (answer.action) dispatchAction(answer.action)
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Error desconocido'
      setMessages((current) => [
        ...current,
        {
          id: nextId.current++,
          role: 'assistant',
          text: `No pude conectar con el asistente: ${detail}`,
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  function toggleOption(messageId: number, optionId: string, multiple: boolean) {
    setSelections((current) => {
      const selected = current[messageId] ?? []
      if (!multiple) return { ...current, [messageId]: [optionId] }
      return {
        ...current,
        [messageId]: selected.includes(optionId)
          ? selected.filter((id) => id !== optionId)
          : [...selected, optionId],
      }
    })
  }

  function submitSelection(message: ChatMessage) {
    if (!message.options || message.answered) return
    const selected = selections[message.id] ?? []
    if (!selected.length) return
    const labels = message.options
      .filter((option) => selected.includes(option.id))
      .map((option) => option.label)
    if (!labels.length) return
    setMessages((current) =>
      current.map((item) => (item.id === message.id ? { ...item, answered: true } : item)),
    )
    void sendMessage(`Seleccioné: ${labels.join(', ')}`)
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLButtonElement>) {
    if (popout) return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragState.current = {
      offsetX: event.clientX - position.x,
      offsetY: event.clientY - position.y,
      moved: false,
    }
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragState.current
    if (!drag) return
    const nextX = clamp(event.clientX - drag.offsetX, 8, window.innerWidth - BUBBLE_SIZE - 8)
    const nextY = clamp(event.clientY - drag.offsetY, 8, window.innerHeight - BUBBLE_SIZE - 8)
    if (Math.abs(nextX - position.x) > 3 || Math.abs(nextY - position.y) > 3) {
      drag.moved = true
    }
    setPosition({ x: nextX, y: nextY })
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLButtonElement>) {
    const drag = dragState.current
    dragState.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    if (drag?.moved) suppressClick.current = true
  }

  function handleBubbleClick() {
    if (suppressClick.current) {
      suppressClick.current = false
      return
    }
    setOpen((current) => !current)
  }

  function dispatchAction(action: ChatAction) {
    if (popout && window.opener && !window.opener.closed) {
      window.opener.postMessage(
        { type: 'dlu-chat-action', action },
        window.location.origin,
      )
      return
    }
    onAction?.(action)
  }

  const alignRight = position.x + BUBBLE_SIZE / 2 > window.innerWidth / 2
  const panelHeight = Math.min(580, window.innerHeight - 112)
  const openBelow = position.y < panelHeight + 24
  const panelGap = 12
  const availableWidth = alignRight
    ? position.x + BUBBLE_SIZE - 8
    : window.innerWidth - position.x - 8
  const availableHeight = openBelow
    ? window.innerHeight - (position.y + BUBBLE_SIZE + panelGap) - 8
    : position.y - panelGap - 8

  function openPopout() {
    const url = new URL(window.location.href)
    url.searchParams.set('chat', 'popout')
    if (conversationId.current) url.searchParams.set('conv', conversationId.current)
    else url.searchParams.delete('conv')
    const popup = window.open(
      url.toString(),
      'dlu-fatima-chat',
      'popup=yes,width=430,height=720,menubar=no,toolbar=no,location=no,status=no',
    )
    if (popup) {
      popup.focus()
      if (!popout) setOpen(false)
    }
  }

  function resetChat() {
    conversationId.current = null
    setMessages([{ id: nextId.current++, role: 'assistant', text: GREETING }])
    setSelections({})
    setInput('')
  }

  return (
    <div
      className={popout ? 'flex h-screen w-screen flex-col' : 'fixed z-50'}
      style={
        popout
          ? undefined
          : { left: position.x, top: position.y, width: BUBBLE_SIZE, height: BUBBLE_SIZE }
      }
    >
      {(open || popout) && (
        <section
          className={`animate-chat-in flex flex-col overflow-hidden bg-white ${
            popout
              ? 'h-full w-full'
              : 'absolute h-[min(580px,calc(100vh-7rem))] rounded-2xl border border-white/70 shadow-[0_24px_70px_rgba(11,33,64,0.28)]'
          }`}
          style={
            popout
              ? undefined
              : {
                  ...(alignRight ? { right: 0 } : { left: 0 }),
                  ...(openBelow ? { top: BUBBLE_SIZE + panelGap } : { bottom: BUBBLE_SIZE + panelGap }),
                  width: 'min(390px, calc(100vw - 2.5rem))',
                  maxWidth: Math.max(160, availableWidth),
                  maxHeight: Math.max(160, availableHeight),
                }
          }
        >
          <header className="flex items-center gap-3 bg-gradient-to-r from-navy via-[#0d3974] to-blue px-4 py-3.5 text-white">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/15 ring-1 ring-white/20">
              <Bot size={19} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">Fátima</p>
              <p className="flex items-center gap-1.5 text-[11px] text-white/70">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${chatApiUrl ? 'bg-emerald-300' : 'bg-amber-300'}`}
                />
                {chatApiUrl ? 'En línea · Foundry' : 'Sin configurar'}
              </p>
            </div>
            <button
              type="button"
              onClick={resetChat}
              aria-label="Nueva conversación"
              title="Nueva conversación"
              className="rounded-lg p-1.5 text-white/70 transition hover:bg-white/15 hover:text-white"
            >
              <RotateCcw size={16} />
            </button>
            {!popout && (
              <button
                type="button"
                onClick={openPopout}
                aria-label="Separar en una ventana"
                title="Separar en una ventana"
                className="rounded-lg p-1.5 text-white/70 transition hover:bg-white/15 hover:text-white"
              >
                <ExternalLink size={16} />
              </button>
            )}
            <button
              type="button"
              onClick={() => (popout ? window.close() : setOpen(false))}
              aria-label={popout ? 'Cerrar ventana' : 'Cerrar chat'}
              title={popout ? 'Cerrar ventana' : 'Cerrar chat'}
              className="rounded-lg p-1.5 text-white/70 transition hover:bg-white/15 hover:text-white"
            >
              {popout ? <X size={19} /> : <ChevronDown size={19} />}
            </button>
          </header>

          <div
            ref={listRef}
            aria-live="polite"
            className="flex-1 space-y-3 overflow-y-auto bg-[#f7f9fd] px-4 py-4"
          >
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex gap-2 ${message.role === 'user' ? 'justify-end' : 'items-start'}`}
              >
                {message.role === 'assistant' && (
                  <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-blue-soft text-blue">
                    <Bot size={15} />
                  </span>
                )}
                <div className="max-w-[86%] space-y-2">
                  <div
                    className={`whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-sm ${
                      message.role === 'user'
                        ? 'rounded-tr-sm bg-blue text-white'
                        : 'rounded-tl-sm border border-line bg-white text-navy'
                    }`}
                  >
                    {message.text}
                  </div>
                  {message.role === 'assistant' && message.options && !message.answered && (
                    <div className="rounded-xl border border-line bg-white p-2.5 shadow-sm">
                      <p className="mb-2 px-1 text-[10px] font-bold uppercase tracking-wide text-muted">
                        {message.multiple ? 'Marca una o varias' : 'Elige una opción'}
                      </p>
                      <div className="space-y-0.5">
                        {message.options.map((option) => {
                          const selected = selections[message.id] ?? []
                          return (
                            <label
                              key={option.id}
                              className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-navy transition hover:bg-surface-2"
                            >
                              <input
                                type={message.multiple ? 'checkbox' : 'radio'}
                                name={`chat-options-${message.id}`}
                                checked={selected.includes(option.id)}
                                onChange={() =>
                                  toggleOption(message.id, option.id, message.multiple === true)
                                }
                                className="h-4 w-4 shrink-0 accent-blue"
                              />
                              <span>{option.label}</span>
                            </label>
                          )
                        })}
                      </div>
                      <button
                        type="button"
                        onClick={() => submitSelection(message)}
                        disabled={!(selections[message.id] ?? []).length || loading}
                        className="mt-2 w-full rounded-lg bg-blue py-2 text-xs font-bold text-white transition hover:bg-blue-bright disabled:cursor-not-allowed disabled:bg-blue/30"
                      >
                        Enviar selección
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex items-start gap-2">
                <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-blue-soft text-blue">
                  <Bot size={15} />
                </span>
                <div className="flex items-center gap-1 rounded-2xl rounded-tl-sm border border-line bg-white px-4 py-3 shadow-sm">
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue [animation-delay:-0.3s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue [animation-delay:-0.15s]" />
                  <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-blue" />
                </div>
              </div>
            )}

          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault()
              void sendMessage(input)
            }}
            className="border-t border-line bg-white p-3"
          >
            <div className="flex items-end gap-2 rounded-xl border border-line bg-surface-2 p-1.5 transition focus-within:border-blue/40 focus-within:bg-white">
              <input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={chatApiUrl ? 'Escribe tu pregunta...' : 'Bot no configurado'}
                aria-label="Escribe tu pregunta"
                disabled={!chatApiUrl || loading}
                className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm text-navy outline-none placeholder:text-muted disabled:cursor-not-allowed"
              />
              <button
                type="submit"
                disabled={!chatApiUrl || !input.trim() || loading}
                aria-label="Enviar mensaje"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-blue text-white transition hover:bg-blue-bright disabled:cursor-not-allowed disabled:bg-blue/30"
              >
                {loading ? <LoaderCircle className="animate-spin" size={18} /> : <Send size={17} />}
              </button>
            </div>
          </form>
        </section>
      )}

      {!popout && !open && (
        <div
          className={`absolute bottom-1/2 -translate-y-1/2 ${
            alignRight ? 'right-full mr-3' : 'left-full ml-3'
          }`}
        >
          <div className="animate-float rounded-xl bg-white px-3.5 py-2.5 shadow-[0_10px_30px_rgba(11,33,64,0.18)] ring-1 ring-line">
            <span className="flex items-center gap-1.5 whitespace-nowrap text-sm font-bold text-navy">
              <Sparkles size={14} className="text-blue" />
              Pregúntame lo que quieras
            </span>
            <span
              className={`absolute top-1/2 h-3 w-3 -translate-y-1/2 rotate-45 rounded-[2px] bg-white ring-1 ring-line ${
                alignRight ? '-right-1.5' : '-left-1.5'
              }`}
            />
          </div>
        </div>
      )}

      {!popout && (
        <button
          type="button"
          onClick={handleBubbleClick}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          aria-label={open ? 'Cerrar chat' : 'Abrir chat'}
          aria-expanded={open}
          title="Arrastra para mover"
          className="relative grid h-14 w-14 touch-none select-none place-items-center rounded-full bg-gradient-to-br from-blue to-blue-bright text-white shadow-[0_14px_30px_rgba(0,111,255,0.42)] transition-transform duration-200 hover:-translate-y-1 hover:scale-105 focus:outline-none focus:ring-4 focus:ring-blue/25 active:cursor-grabbing"
        >
          {!open && <span className="absolute inset-0 animate-bubble-pulse rounded-full bg-blue/30" />}
          {open ? <X size={24} className="relative" /> : <MessageCircle size={25} className="relative" />}
          {!open && (
            <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-400" />
          )}
        </button>
      )}
    </div>
  )
}
