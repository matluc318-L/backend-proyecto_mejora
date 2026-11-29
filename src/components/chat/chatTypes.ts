import type { ChatAction } from '../../lib/chatActions'

export type ChatOption = {
  id: string
  label: string
}

export type ChatMessage = {
  id: number
  role: 'assistant' | 'user'
  text: string
  options?: ChatOption[]
  multiple?: boolean
  answered?: boolean
}

export type BotMessage = {
  text: string
  options?: ChatOption[]
  multiple: boolean
  action?: ChatAction
}

export type ChatWidgetProps = {
  popout?: boolean
  initialConversationId?: string | null
  onAction?: (action: ChatAction) => void
}

export type DragState = {
  offsetX: number
  offsetY: number
  moved: boolean
}

export type ChatPosition = {
  x: number
  y: number
}
