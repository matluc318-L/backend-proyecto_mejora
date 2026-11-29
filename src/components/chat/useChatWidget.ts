import { useCallback, useEffect, useRef, useState } from 'react'
import type { ChatAction } from '../../lib/chatActions'
import { chatApiUrl, isChatConfigured, requestChatMessage } from './chatApi'
import type { ChatMessage, ChatWidgetProps } from './chatTypes'

const GREETING = "Hola. Soy Fátima, guía del panel D'Lu Admin. ¿En qué puedo ayudarte hoy?"
const NO_RESPONSE = 'No recibí una respuesta del asistente. Intenta de nuevo.'
const conversationIdPattern = /^conv_[A-Za-z0-9_-]{1,120}$/

export function useChatWidget({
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
  const generation = useRef(0)
  const request = useRef<AbortController | null>(null)

  const cancelPending = useCallback(() => {
    generation.current += 1
    request.current?.abort()
    request.current = null
    setLoading(false)
  }, [])

  useEffect(
    () => () => {
      generation.current += 1
      request.current?.abort()
      request.current = null
    },
    [],
  )

  useEffect(() => {
    if (initialConversationId === conversationId.current) return
    cancelPending()
    conversationId.current = initialConversationId
    setMessages([{ id: nextId.current++, role: 'assistant', text: GREETING }])
    setSelections({})
    setInput('')
  }, [initialConversationId, cancelPending])

  const dispatchAction = useCallback(
    (action: ChatAction, actionGeneration = generation.current) => {
      if (actionGeneration !== generation.current) return
      if (popout && window.opener && !window.opener.closed) {
        window.opener.postMessage(
          { type: 'dlu-chat-action', action },
          window.location.origin,
        )
        return
      }
      onAction?.(action)
    },
    [popout, onAction],
  )

  const sendMessage = useCallback(
    async (text: string) => {
      const question = text.trim()
      if (!question || !chatApiUrl || loading) return

      const currentGeneration = generation.current
      const controller = new AbortController()
      request.current = controller

      setMessages((current) => [...current, { id: nextId.current++, role: 'user', text: question }])
      setInput('')
      setLoading(true)

      try {
        const response = await requestChatMessage({
          message: question,
          conversationId: conversationId.current,
          signal: controller.signal,
        })
        if (currentGeneration !== generation.current) return

        if (response.conversationId) conversationId.current = response.conversationId
        const answer = response.message ?? { text: NO_RESPONSE, multiple: false }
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
        if (answer.action) dispatchAction(answer.action, currentGeneration)
      } catch (error) {
        if (currentGeneration !== generation.current) return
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
        if (currentGeneration === generation.current) {
          request.current = null
          setLoading(false)
        }
      }
    },
    [loading, dispatchAction],
  )

  const toggleOption = useCallback((messageId: number, optionId: string, multiple: boolean) => {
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
  }, [])

  const submitSelection = useCallback(
    (message: ChatMessage) => {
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
    },
    [selections, sendMessage],
  )

  const resetChat = useCallback(() => {
    cancelPending()
    conversationId.current = null
    setMessages([{ id: nextId.current++, role: 'assistant', text: GREETING }])
    setSelections({})
    setInput('')
  }, [cancelPending])

  const toggleOpen = useCallback(() => setOpen((current) => !current), [])

  const closeChat = useCallback(() => {
    if (popout) window.close()
    else setOpen(false)
  }, [popout])

  const openPopout = useCallback(() => {
    const url = new URL(window.location.href)
    url.searchParams.set('chat', 'popout')
    const currentConversation = conversationId.current
    if (currentConversation && conversationIdPattern.test(currentConversation)) {
      url.searchParams.set('conv', currentConversation)
    } else {
      url.searchParams.delete('conv')
    }
    const popup = window.open(
      url.toString(),
      'dlu-fatima-chat',
      'popup=yes,width=430,height=720,menubar=no,toolbar=no,location=no,status=no',
    )
    if (popup) {
      popup.focus()
      if (!popout) setOpen(false)
    }
  }, [popout])

  return {
    open,
    input,
    loading,
    messages,
    selections,
    configured: isChatConfigured,
    setInput,
    sendMessage,
    resetChat,
    toggleOption,
    submitSelection,
    dispatchAction,
    toggleOpen,
    closeChat,
    openPopout,
  }
}
