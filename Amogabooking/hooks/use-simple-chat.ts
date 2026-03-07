'use client'

import type { UIMessage, UIDataTypes, ChatStatus } from 'ai'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import { useCallback, useMemo } from 'react'

/**
 * Options for the useSimpleChat hook
 */
export interface UseSimpleChatOptions<
  TMetadata extends Record<string, unknown> = Record<string, unknown>,
> {
  /** Called when an error occurs */
  onError?: (error: Error) => void
  /** Called when a chat turn finishes */
  onFinish?: (data: { messages: UIMessage<TMetadata, UIDataTypes>[] }) => void
}

/**
 * Return type for the useSimpleChat hook
 */
export interface UseSimpleChatReturn<
  TMetadata extends Record<string, unknown> = Record<string, unknown>,
> {
  /** All messages in the conversation */
  messages: UIMessage<TMetadata, UIDataTypes>[]
  /** Current chat status */
  status: ChatStatus
  /** Any error that occurred */
  error: Error | undefined
  /** Send a message */
  sendMessage: (text: string) => Promise<void>
  /** Stop the current streaming response */
  stop: () => void
  /** Clear all messages and start fresh */
  clearMessages: () => void
}

/**
 * A simple chat hook using AI SDK 6 with DefaultChatTransport.
 * This replaces the workflow-based multi-turn chat with standard streaming.
 */
export function useSimpleChat<
  TMetadata extends Record<string, unknown> = Record<string, unknown>,
>(options: UseSimpleChatOptions<TMetadata> = {}): UseSimpleChatReturn<TMetadata> {
  const { onError, onFinish } = options

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: '/api/chat',
      }),
    []
  )

  const {
    messages,
    sendMessage: baseSendMessage,
    status,
    error,
    stop,
    setMessages,
  } = useChat<UIMessage<TMetadata, UIDataTypes>>({
    onError: (err) => {
      console.error('Chat error:', err)
      onError?.(err)
    },
    onFinish: (data) => {
      onFinish?.(data)
    },
    transport,
  })

  const sendMessage = useCallback(
    async (text: string) => {
      await baseSendMessage({
        text,
        metadata: { createdAt: Date.now() } as unknown as TMetadata,
      })
    },
    [baseSendMessage]
  )

  const clearMessages = useCallback(() => {
    setMessages([])
    stop()
  }, [setMessages, stop])

  return {
    messages,
    status,
    error,
    sendMessage,
    stop,
    clearMessages,
  }
}
