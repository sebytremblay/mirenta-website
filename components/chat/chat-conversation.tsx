"use client"

import { useEffect, useMemo, useState, useTransition } from "react"

import { ChatComposer } from "@/components/chat/chat-composer"
import { ChatThread } from "@/components/chat/chat-thread"
import {
  cancelMessageAction,
  refreshConversationAction,
  sendMessageAction,
} from "@/lib/chat/actions"
import {
  activePath,
  isInFlightStatus,
  upsertMessage,
  visibleTranscript,
} from "@/lib/chat/path"
import { createClient } from "@/lib/supabase/client"

function optimisticUserMessage(
  conversationId: string,
  organizationId: string,
  text: string,
  parentId: string | null
): models.IMessage {
  const now = new Date().toISOString()
  return {
    id: `optimistic-${crypto.randomUUID()}`,
    conversation_id: conversationId,
    organization_id: organizationId,
    parent_message_id: parentId,
    role: "user",
    author_id: null,
    content: [{ type: "text", text }],
    text_content: text,
    status: "complete",
    error: null,
    model: null,
    finish_reason: null,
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

function asMessage(row: Record<string, unknown>): models.IMessage | null {
  if (typeof row.id !== "string" || typeof row.conversation_id !== "string") {
    return null
  }
  return row as unknown as models.IMessage
}

function asConversation(
  row: Record<string, unknown>
): Partial<models.IConversation> | null {
  if (typeof row.id !== "string") return null
  return row as unknown as Partial<models.IConversation>
}

export function ChatConversation({
  conversation: initialConversation,
  initialMessages,
}: {
  conversation: models.IConversation
  initialMessages: models.IMessage[]
}) {
  const [conversation, setConversation] = useState(initialConversation)
  const [messages, setMessages] = useState(initialMessages)
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, startTransition] = useTransition()

  const leafId = conversation.current_leaf_message_id
  const path = useMemo(
    () => activePath(messages, leafId),
    [messages, leafId]
  )
  const transcript = useMemo(() => visibleTranscript(path), [path])

  const streamingMessage = useMemo(
    () =>
      [...messages]
        .reverse()
        .find(
          (message) =>
            message.role === "assistant" && isInFlightStatus(message.status)
        ) ?? null,
    [messages]
  )
  const streamingMessageId = streamingMessage?.id ?? null

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel(`chat:${conversation.id}`)
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversation.id}`,
        },
        (payload) => {
          if (payload.eventType === "DELETE") {
            const oldRow = payload.old as Record<string, unknown>
            const id = typeof oldRow.id === "string" ? oldRow.id : null
            if (!id) return
            setMessages((current) =>
              current.filter((message) => message.id !== id)
            )
            return
          }

          const next = asMessage(payload.new as Record<string, unknown>)
          if (!next || next.deleted_at) return

          setMessages((current) => upsertMessage(current, next))
          if (
            next.role === "assistant" ||
            next.role === "user" ||
            next.role === "tool"
          ) {
            setConversation((current) => ({
              ...current,
              current_leaf_message_id: next.id,
              last_message_at: next.created_at,
            }))
          }
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "conversations",
          filter: `id=eq.${conversation.id}`,
        },
        (payload) => {
          const next = asConversation(payload.new as Record<string, unknown>)
          if (!next) return
          setConversation((current) => ({ ...current, ...next }))
        }
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [conversation.id])

  // If we land mid-stream (or Realtime is delayed), refresh until settled.
  useEffect(() => {
    if (!streamingMessageId) return

    const interval = window.setInterval(() => {
      void refreshConversationAction(conversation.id).then((result) => {
        if (result.error || !result.conversation) return
        setConversation(result.conversation)
        setMessages(result.messages)
      })
    }, 2500)

    return () => window.clearInterval(interval)
  }, [conversation.id, streamingMessageId])

  function handleSubmit(value: string) {
    setError(null)
    const parentId = leafId
    const optimistic = optimisticUserMessage(
      conversation.id,
      conversation.organization_id,
      value,
      parentId
    )
    setMessages((current) => [...current, optimistic])
    setConversation((current) => ({
      ...current,
      current_leaf_message_id: optimistic.id,
    }))

    startTransition(async () => {
      const result = await sendMessageAction(conversation.id, value)
      if (result.error || !result.assistantMessage) {
        setMessages((current) =>
          current.filter((message) => message.id !== optimistic.id)
        )
        setConversation((current) => ({
          ...current,
          current_leaf_message_id: parentId,
        }))
        setError(result.error ?? "Failed to send message.")
        return
      }

      const assistant = result.assistantMessage
      const refreshed = await refreshConversationAction(conversation.id)
      if (refreshed.conversation && !refreshed.error) {
        setConversation(refreshed.conversation)
        setMessages(refreshed.messages)
        return
      }

      setMessages((current) => {
        const withoutOptimistic = current.filter(
          (message) => message.id !== optimistic.id
        )
        const userMessage: models.IMessage = {
          ...optimistic,
          id: assistant.parent_message_id ?? optimistic.id,
          parent_message_id: parentId,
        }
        return upsertMessage(
          upsertMessage(withoutOptimistic, userMessage),
          assistant
        )
      })
      setConversation((current) => ({
        ...current,
        current_leaf_message_id: assistant.id,
      }))
    })
  }

  function handleCancel() {
    if (!streamingMessage) return
    startTransition(async () => {
      const result = await cancelMessageAction(
        streamingMessage.id,
        conversation.id
      )
      if (result.error) {
        setError(result.error)
        return
      }
      if (result.message) {
        setMessages((current) => upsertMessage(current, result.message!))
      }
    })
  }

  return (
    <div className="relative flex min-h-0 flex-1 flex-col bg-background">
      <header className="shrink-0 px-6 py-4">
        <h1 className="text-sm font-medium text-muted-foreground">
          {conversation.title || "New chat"}
        </h1>
      </header>

      <ChatThread messages={transcript} className="min-h-0 flex-1" />

      <div className="shrink-0 px-4 pb-6">
        <div className="mx-auto w-full max-w-2xl space-y-2">
          {error ? (
            <p className="text-center text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
          <ChatComposer
            rounded="full"
            placeholder="Ask me anything"
            onSubmit={handleSubmit}
            onCancel={handleCancel}
            isSubmitting={isSubmitting && !streamingMessage}
            isStreaming={Boolean(streamingMessage)}
            disabled={isSubmitting && !streamingMessage}
          />
        </div>
      </div>
    </div>
  )
}
