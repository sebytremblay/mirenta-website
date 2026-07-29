"use client"

import { useEffect, useMemo, useRef, useState, useTransition } from "react"

import { ChatComposer } from "@/components/chat/chat-composer"
import { ChatThread } from "@/components/chat/chat-thread"
import {
  cancelMessageAction,
  sendMessageAction,
} from "@/lib/chat/actions"
import {
  buildTranscript,
  isInFlight,
  messageText,
} from "@/lib/chat/active-path"
import { createClient } from "@/lib/supabase/client"

function upsertMessage(
  messages: models.IMessage[],
  next: models.IMessage
): models.IMessage[] {
  const index = messages.findIndex((message) => message.id === next.id)
  if (index === -1) return [...messages, next]
  const copy = [...messages]
  copy[index] = next
  return copy
}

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
  const [isPending, startTransition] = useTransition()
  const optimisticIdRef = useRef<string | null>(null)
  const [serverSnapshot, setServerSnapshot] = useState({
    conversation: initialConversation,
    messages: initialMessages,
  })

  if (
    initialConversation !== serverSnapshot.conversation ||
    initialMessages !== serverSnapshot.messages
  ) {
    setServerSnapshot({
      conversation: initialConversation,
      messages: initialMessages,
    })
    setConversation(initialConversation)
    setMessages(initialMessages)
  }

  const transcript = useMemo(
    () => buildTranscript(messages, conversation.current_leaf_message_id),
    [messages, conversation.current_leaf_message_id]
  )

  // Prefer the real in-flight assistant row (not the synthetic steps placeholder).
  const streamingMessage = messages.find(
    (message) =>
      message.role === "assistant" &&
      isInFlight(message.status) &&
      !message.id.startsWith("optimistic-")
  )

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
            const oldRow = payload.old as { id?: string } | null
            if (!oldRow?.id) return
            setMessages((current) =>
              current.filter((message) => message.id !== oldRow.id)
            )
            return
          }

          const row = payload.new as models.IMessage | null
          if (!row?.id) return

          setMessages((current) => {
            let next = upsertMessage(current, row)

            // Drop the optimistic user bubble once the real user row arrives.
            if (
              row.role === "user" &&
              optimisticIdRef.current &&
              messageText(row).trim()
            ) {
              const optimisticId = optimisticIdRef.current
              next = next.filter((message) => message.id !== optimisticId)
              optimisticIdRef.current = null
            }

            return next
          })

          // Inserts bump `current_leaf_message_id` via DB trigger. Skip
          // intermediate tool / tool-call-only rows so the streaming answer
          // leaf (and its step timeline) stay visible until conversations
          // Realtime confirms the new leaf.
          if (payload.eventType === "INSERT") {
            const isIntermediate =
              row.role === "tool" ||
              (row.role === "assistant" &&
                Array.isArray(row.content) &&
                row.content.some(
                  (part) =>
                    part &&
                    typeof part === "object" &&
                    "type" in part &&
                    part.type === "tool_call"
                ) &&
                !messageText(row).trim() &&
                !isInFlight(row.status))

            if (!isIntermediate) {
              setConversation((current) => ({
                ...current,
                current_leaf_message_id: row.id,
                last_message_at: row.created_at,
              }))
            }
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
          const row = payload.new as models.IConversation | null
          if (!row?.id) return
          setConversation(row)
        }
      )
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [conversation.id])

  function handleSubmit(value: string) {
    setError(null)
    const parentId = conversation.current_leaf_message_id
    const optimistic = optimisticUserMessage(
      conversation.id,
      conversation.organization_id,
      value,
      parentId
    )
    optimisticIdRef.current = optimistic.id
    setMessages((current) => [...current, optimistic])

    startTransition(async () => {
      const result = await sendMessageAction(conversation.id, value)
      if (result.error) {
        setError(result.error)
        setMessages((current) =>
          current.filter((message) => message.id !== optimistic.id)
        )
        optimisticIdRef.current = null
        return
      }

      if (result.messages) setMessages(result.messages)
      if (result.conversation) setConversation(result.conversation)
      optimisticIdRef.current = null
    })
  }

  function handleCancel() {
    if (!streamingMessage) return
    setError(null)
    startTransition(async () => {
      const result = await cancelMessageAction(
        streamingMessage.id,
        conversation.id
      )
      if (result.error) {
        setError(result.error)
        return
      }
      if (result.messages) setMessages(result.messages)
      if (result.conversation) setConversation(result.conversation)
    })
  }

  return (
    <div className="relative flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background">
      <header className="shrink-0 px-6 py-4">
        <h1 className="text-sm font-medium text-muted-foreground">
          {conversation.title || "New chat"}
        </h1>
      </header>

      <div className="relative min-h-0 flex-1 overflow-hidden">
        <ChatThread items={transcript} className="absolute inset-0" />
      </div>

      <div className="shrink-0 bg-background px-4 pt-3 pb-4">
        <div className="mx-auto w-full max-w-2xl">
          {error ? (
            <p className="mb-2 text-center text-xs text-destructive">{error}</p>
          ) : null}
          <ChatComposer
            rounded="full"
            placeholder="Ask me anything"
            onSubmit={handleSubmit}
            onCancel={handleCancel}
            disabled={isPending}
            isStreaming={Boolean(streamingMessage)}
          />
        </div>
      </div>
    </div>
  )
}
