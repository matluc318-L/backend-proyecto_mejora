import { useEffect, useRef } from 'react'
import { Bot } from 'lucide-react'
import type { ChatMessage } from './chatTypes'

type ChatMessagesProps = {
  messages: ChatMessage[]
  selections: Record<number, string[]>
  loading: boolean
  open: boolean
  onToggleOption: (messageId: number, optionId: string, multiple: boolean) => void
  onSubmitSelection: (message: ChatMessage) => void
}

export function ChatMessages({
  messages,
  selections,
  loading,
  open,
  onToggleOption,
  onSubmitSelection,
}: ChatMessagesProps) {
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const list = listRef.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages, loading, open])

  return (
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
                            onToggleOption(message.id, option.id, message.multiple === true)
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
                  onClick={() => onSubmitSelection(message)}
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
  )
}
