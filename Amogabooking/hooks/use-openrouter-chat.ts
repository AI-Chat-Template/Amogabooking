'use client';

import { useChat, type Message } from '@ai-sdk/react';

export interface UseOpenRouterChatOptions {
  initialMessages?: Message[];
  onError?: (error: Error) => void;
}

/**
 * Simple chat hook using OpenRouter directly (no workflow).
 * Uses the standard AI SDK useChat hook with the OpenRouter API endpoint.
 */
export function useOpenRouterChat(options: UseOpenRouterChatOptions = {}) {
  const { initialMessages, onError } = options;

  const chat = useChat({
    api: '/api/openrouter-chat',
    initialMessages,
    onError: (error) => {
      console.error('OpenRouter chat error:', error);
      onError?.(error);
    },
  });

  return {
    messages: chat.messages,
    input: chat.input,
    handleInputChange: chat.handleInputChange,
    handleSubmit: chat.handleSubmit,
    isLoading: chat.isLoading,
    error: chat.error,
    reload: chat.reload,
    stop: chat.stop,
    setMessages: chat.setMessages,
    append: chat.append,
  };
}
