import { ChatLauncher } from './chat/ChatLauncher'
import { ChatPanel } from './chat/ChatPanel'
import type { ChatWidgetProps } from './chat/chatTypes'
import { useChatPosition } from './chat/useChatPosition'
import { useChatWidget } from './chat/useChatWidget'

export function ChatWidget({
  popout = false,
  initialConversationId = null,
  onAction,
}: ChatWidgetProps) {
  const chat = useChatWidget({ popout, initialConversationId, onAction })
  const position = useChatPosition(popout, chat.toggleOpen)

  const containerClassName = popout ? 'flex h-screen w-screen flex-col' : 'fixed z-50'
  const panelClassName = `animate-chat-in flex flex-col overflow-hidden bg-white ${
    popout
      ? 'h-full w-full'
      : 'absolute h-[min(580px,calc(100vh-7rem))] rounded-2xl border border-white/70 shadow-[0_24px_70px_rgba(11,33,64,0.28)]'
  }`

  return (
    <div className={containerClassName} style={position.containerStyle}>
      {(chat.open || popout) && (
        <ChatPanel
          popout={popout}
          panelClassName={panelClassName}
          panelStyle={position.panelStyle}
          configured={chat.configured}
          open={chat.open}
          input={chat.input}
          loading={chat.loading}
          messages={chat.messages}
          selections={chat.selections}
          onReset={chat.resetChat}
          onPopout={chat.openPopout}
          onClose={chat.closeChat}
          onToggleOption={chat.toggleOption}
          onSubmitSelection={chat.submitSelection}
          onInputChange={chat.setInput}
          onSend={chat.sendMessage}
        />
      )}
      {!popout && (
        <ChatLauncher
          open={chat.open}
          alignRight={position.alignRight}
          onBubbleClick={position.handleBubbleClick}
          onPointerDown={position.handlePointerDown}
          onPointerMove={position.handlePointerMove}
          onPointerUp={position.handlePointerUp}
        />
      )}
    </div>
  )
}
