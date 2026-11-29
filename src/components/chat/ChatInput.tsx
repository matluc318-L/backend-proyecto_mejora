import { LoaderCircle, Send } from 'lucide-react'

type ChatInputProps = {
  input: string
  configured: boolean
  loading: boolean
  onInputChange: (value: string) => void
  onSend: (text: string) => void | Promise<void>
}

export function ChatInput({
  input,
  configured,
  loading,
  onInputChange,
  onSend,
}: ChatInputProps) {
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void onSend(input)
      }}
      className="border-t border-line bg-white p-3"
    >
      <div className="flex items-end gap-2 rounded-xl border border-line bg-surface-2 p-1.5 transition focus-within:border-blue/40 focus-within:bg-white">
        <input
          value={input}
          onChange={(event) => onInputChange(event.target.value)}
          placeholder={configured ? 'Escribe tu pregunta...' : 'Bot no configurado'}
          aria-label="Escribe tu pregunta"
          disabled={!configured || loading}
          className="min-w-0 flex-1 bg-transparent px-2 py-2 text-sm text-navy outline-none placeholder:text-muted disabled:cursor-not-allowed"
        />
        <button
          type="submit"
          disabled={!configured || !input.trim() || loading}
          aria-label="Enviar mensaje"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-blue text-white transition hover:bg-blue-bright disabled:cursor-not-allowed disabled:bg-blue/30"
        >
          {loading ? <LoaderCircle className="animate-spin" size={18} /> : <Send size={17} />}
        </button>
      </div>
    </form>
  )
}
