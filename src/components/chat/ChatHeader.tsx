import { Bot, ChevronDown, ExternalLink, RotateCcw, X } from 'lucide-react'

type ChatHeaderProps = {
  popout: boolean
  configured: boolean
  onReset: () => void
  onPopout: () => void
  onClose: () => void
}

export function ChatHeader({ popout, configured, onReset, onPopout, onClose }: ChatHeaderProps) {
  return (
    <header className="flex items-center gap-3 bg-gradient-to-r from-navy via-[#0d3974] to-blue px-4 py-3.5 text-white">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-white/15 ring-1 ring-white/20">
        <Bot size={19} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold">Fátima</p>
        <p className="flex items-center gap-1.5 text-[11px] text-white/70">
          <span
            className={`h-1.5 w-1.5 rounded-full ${configured ? 'bg-emerald-300' : 'bg-amber-300'}`}
          />
          {configured ? 'En línea · Foundry' : 'Sin configurar'}
        </p>
      </div>
      <button
        type="button"
        onClick={onReset}
        aria-label="Nueva conversación"
        title="Nueva conversación"
        className="rounded-lg p-1.5 text-white/70 transition hover:bg-white/15 hover:text-white"
      >
        <RotateCcw size={16} />
      </button>
      {!popout && (
        <button
          type="button"
          onClick={onPopout}
          aria-label="Separar en una ventana"
          title="Separar en una ventana"
          className="rounded-lg p-1.5 text-white/70 transition hover:bg-white/15 hover:text-white"
        >
          <ExternalLink size={16} />
        </button>
      )}
      <button
        type="button"
        onClick={onClose}
        aria-label={popout ? 'Cerrar ventana' : 'Cerrar chat'}
        title={popout ? 'Cerrar ventana' : 'Cerrar chat'}
        className="rounded-lg p-1.5 text-white/70 transition hover:bg-white/15 hover:text-white"
      >
        {popout ? <X size={19} /> : <ChevronDown size={19} />}
      </button>
    </header>
  )
}
