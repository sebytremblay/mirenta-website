"use client"

import { useState } from "react"

import { ChatComposer } from "@/components/chat/chat-composer"
import { ChatThread } from "@/components/chat/chat-thread"

function textMessage(
  conversationId: string,
  organizationId: string,
  role: models.MessageRole,
  text: string,
  parentId: string | null = null
): models.IMessage {
  const now = new Date().toISOString()
  return {
    id: crypto.randomUUID(),
    conversation_id: conversationId,
    organization_id: organizationId,
    parent_message_id: parentId,
    role,
    author_id: null,
    content: [{ type: "text", text }],
    text_content: text,
    status: "complete",
    error: null,
    model: role === "assistant" ? "claude-sonnet-4-5" : null,
    finish_reason: role === "assistant" ? "stop" : null,
    prompt_tokens: null,
    completion_tokens: null,
    total_tokens: 0,
    latency_ms: null,
    metadata: {},
    created_at: now,
    updated_at: now,
    deleted_at: null,
  }
}

export function ChatConversation({
  conversationId,
  organizationId,
  title,
  initialMessages,
}: {
  conversationId: string
  organizationId: string
  title: string
  initialMessages: models.IMessage[]
}) {
  const [messages, setMessages] = useState(initialMessages)

  function handleSubmit(value: string) {
    const userMessage = textMessage(
      conversationId,
      organizationId,
      "user",
      value,
      messages.at(-1)?.id ?? null
    )
    const assistantMessage = textMessage(
      conversationId,
      organizationId,
      "assistant",
      "Got it — I'll keep working on that and update the thread as I go.",
      userMessage.id
    )
    setMessages((current) => [...current, userMessage, assistantMessage])
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col bg-background">
      <header className="shrink-0 px-6 py-4">
        <h1 className="text-sm font-medium text-muted-foreground">{title}</h1>
      </header>

      <ChatThread messages={messages} className="min-h-0 flex-1" />

      <div className="shrink-0 px-4 pb-6">
        <div className="mx-auto w-full max-w-2xl">
          <ChatComposer
            rounded="full"
            placeholder="Ask me anything"
            onSubmit={handleSubmit}
          />
        </div>
      </div>
    </div>
  )
}
