import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import type { ChatPosition, DragState } from './chatTypes'

export const BUBBLE_SIZE = 56
const PANEL_GAP = 12

export function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

export function useChatPosition(popout: boolean, onToggleOpen: () => void) {
  const [position, setPosition] = useState<ChatPosition>(() => ({
    x: 20,
    y: Math.max(8, window.innerHeight - 20 - BUBBLE_SIZE),
  }))
  const dragState = useRef<DragState | null>(null)
  const suppressClick = useRef(false)

  useEffect(() => {
    if (popout) return
    function handleResize() {
      setPosition((current) => ({
        x: clamp(current.x, 8, window.innerWidth - BUBBLE_SIZE - 8),
        y: clamp(current.y, 8, window.innerHeight - BUBBLE_SIZE - 8),
      }))
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [popout])

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      if (popout) return
      event.currentTarget.setPointerCapture(event.pointerId)
      dragState.current = {
        offsetX: event.clientX - position.x,
        offsetY: event.clientY - position.y,
        moved: false,
      }
    },
    [popout, position.x, position.y],
  )

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLButtonElement>) => {
      const drag = dragState.current
      if (!drag || popout) return
      const nextX = clamp(event.clientX - drag.offsetX, 8, window.innerWidth - BUBBLE_SIZE - 8)
      const nextY = clamp(event.clientY - drag.offsetY, 8, window.innerHeight - BUBBLE_SIZE - 8)
      if (Math.abs(nextX - position.x) > 3 || Math.abs(nextY - position.y) > 3) {
        drag.moved = true
      }
      setPosition({ x: nextX, y: nextY })
    },
    [popout, position.x, position.y],
  )

  const handlePointerUp = useCallback((event: ReactPointerEvent<HTMLButtonElement>) => {
    const drag = dragState.current
    dragState.current = null
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
    if (drag?.moved) suppressClick.current = true
  }, [])

  const handleBubbleClick = useCallback(() => {
    if (suppressClick.current) {
      suppressClick.current = false
      return
    }
    onToggleOpen()
  }, [onToggleOpen])

  const alignRight = position.x + BUBBLE_SIZE / 2 > window.innerWidth / 2
  const panelHeight = Math.min(580, window.innerHeight - 112)
  const openBelow = position.y < panelHeight + 24
  const panelGap = PANEL_GAP
  const availableWidth = alignRight
    ? position.x + BUBBLE_SIZE - 8
    : window.innerWidth - position.x - 8
  const availableHeight = openBelow
    ? window.innerHeight - (position.y + BUBBLE_SIZE + panelGap) - 8
    : position.y - panelGap - 8

  const containerStyle: CSSProperties | undefined = popout
    ? undefined
    : { left: position.x, top: position.y, width: BUBBLE_SIZE, height: BUBBLE_SIZE }

  const panelStyle: CSSProperties | undefined = popout
    ? undefined
    : {
        ...(alignRight ? { right: 0 } : { left: 0 }),
        ...(openBelow ? { top: BUBBLE_SIZE + panelGap } : { bottom: BUBBLE_SIZE + panelGap }),
        width: 'min(390px, calc(100vw - 2.5rem))',
        maxWidth: Math.max(160, availableWidth),
        maxHeight: Math.max(160, availableHeight),
      }

  return {
    position,
    dragState,
    suppressClick,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleBubbleClick,
    alignRight,
    panelHeight,
    openBelow,
    panelGap,
    availableWidth,
    availableHeight,
    containerStyle,
    panelStyle,
  }
}
