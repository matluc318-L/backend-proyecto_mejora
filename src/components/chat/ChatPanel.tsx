import type { CSSProperties } from 'react'
import type { ChatMessage } from './chatTypes'
import { ChatHeader } from './ChatHeader'
import { ChatInput } from './ChatInput'
import { ChatMessages } from './ChatMessages'

type ChatPanelProps = {
  popout: boolean
  panelClassName: string
  panelStyle?: CSSProperties
  configured: boolean
  open: boolean
  input: string
  loading: boolean
  messages: ChatMessage[]
  selections: Record<number, string[]>
  onReset: () => void
  onPopout: () => void
  onClose: () => void
  onToggleOption: (messageId: number, optionId: string, multiple: boolean) => void
  onSubmitSelection: (message: ChatMessage) => void
  onInputChange: (value: string) => void
  onSend: (text: string) => void | Promise<void>
}

export function ChatPanel({
  popout,
  panelClassName,
  panelStyle,
  configured,
  open,
  input,
  loading,
  messages,
  selections,
  onReset,
  onPopout,
  onClose,
  onToggleOption,
  onSubmitSelection,
  onInputChange,
  onSend,
}: ChatPanelProps) {
  return (
    <section className={panelClassName} style={panelStyle}>
      <ChatHeader
        popout={popout}
        configured={configured}
        onReset={onReset}
        onPopout={onPopout}
        onClose={onClose}
      />
      <ChatMessages
        messages={messages}
        selections={selections}
        loading={loading}
        open={open}
        onToggleOption={onToggleOption}
        onSubmitSelection={onSubmitSelection}
      />
      <ChatInput
        input={input}
        configured={configured}
        loading={loading}
        onInputChange={onInputChange}
        onSend={onSend}
      />
    </section>
  )
}
