import type { PointerEvent as ReactPointerEvent } from 'react'
import { MessageCircle, Sparkles, X } from 'lucide-react'

type ChatLauncherProps = {
  open: boolean
  alignRight: boolean
  onBubbleClick: () => void
  onPointerDown: (event: ReactPointerEvent<HTMLButtonElement>) => void
  onPointerMove: (event: ReactPointerEvent<HTMLButtonElement>) => void
  onPointerUp: (event: ReactPointerEvent<HTMLButtonElement>) => void
}

export function ChatLauncher({
  open,
  alignRight,
  onBubbleClick,
  onPointerDown,
  onPointerMove,
  onPointerUp,
}: ChatLauncherProps) {
  return (
    <>
      {!open && (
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

      <button
        type="button"
        onClick={onBubbleClick}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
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
    </>
  )
}
