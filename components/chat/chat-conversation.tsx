"use client"

import { useEffect, useEffectEvent, useMemo, useRef, useState, useTransition } from "react"

import { ChatComposer } from "@/components/chat/chat-composer"
import { ChatThread } from "@/components/chat/chat-thread"
import { Button } from "@/components/ui/button"
import { LibraryResourceView } from "@/components/library/library-resource-view"
import {
  cancelMessageAction,
  sendMessageAction,
} from "@/lib/chat/actions"
import {
  buildTranscript,
  isInFlight,
  messageText,
} from "@/lib/chat/active-path"
import {
  createdLibraryResourcesFromTranscript,
  type CreatedLibraryResource,
} from "@/lib/chat/created-resources"
import { loadLibraryResourceAction } from "@/lib/library/actions"
import type { LibraryResourcePayload } from "@/lib/library/resource"
import { createClient } from "@/lib/supabase/client"
import { cn } from "@/lib/utils"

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

function resourceKey(resource: CreatedLibraryResource): string {
  return `${resource.type}:${resource.id}`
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
  const [isPanelPending, startPanelTransition] = useTransition()
  const [panelResource, setPanelResource] =
    useState<LibraryResourcePayload | null>(null)
  const [panelError, setPanelError] = useState<string | null>(null)
  const [activeResourceId, setActiveResourceId] = useState<string | null>(null)
  const optimisticIdRef = useRef<string | null>(null)
  const seenResourceKeysRef = useRef<Set<string> | null>(null)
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

  const createdResources = useMemo(
    () => createdLibraryResourcesFromTranscript(transcript),
    [transcript]
  )

  // Prefer the real in-flight assistant row (not the synthetic steps placeholder).
  const streamingMessage = messages.find(
    (message) =>
      message.role === "assistant" &&
      isInFlight(message.status) &&
      !message.id.startsWith("optimistic-")
  )

  function openResource(resource: CreatedLibraryResource) {
    setActiveResourceId(resource.id)
    setPanelError(null)
    startPanelTransition(async () => {
      const result = await loadLibraryResourceAction(
        resource.id,
        resource.type
      )
      if (result.error || !result.resource) {
        setPanelResource(null)
        setPanelError(result.error ?? "Could not open resource.")
        return
      }
      setPanelResource(result.resource)
      setPanelError(null)
    })
  }

  function closePanel() {
    setPanelResource(null)
    setPanelError(null)
    setActiveResourceId(null)
  }

  const onCreatedResource = useEffectEvent((resource: CreatedLibraryResource) => {
    openResource(resource)
  })

  // Auto-open side-by-side when a create_* tool result first appears this session.
  useEffect(() => {
    if (seenResourceKeysRef.current === null) {
      seenResourceKeysRef.current = new Set(createdResources.map(resourceKey))
      return
    }

    for (const resource of createdResources) {
      const key = resourceKey(resource)
      if (seenResourceKeysRef.current.has(key)) continue
      seenResourceKeysRef.current.add(key)
      onCreatedResource(resource)
      break
    }
  }, [createdResources])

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

  const showPanel = Boolean(panelResource) || isPanelPending || Boolean(panelError)

  return (
    <div className="flex h-full min-h-0 flex-1 flex-row overflow-hidden bg-background">
      <div
        className={cn(
          "relative flex min-h-0 flex-col overflow-hidden",
          showPanel ? "w-1/2 border-r border-border" : "flex-1"
        )}
      >
        <header className="shrink-0 px-6 py-4">
          <h1 className="text-sm font-medium text-muted-foreground">
            {conversation.title || "New chat"}
          </h1>
        </header>

        <div className="relative min-h-0 flex-1 overflow-hidden">
          <ChatThread
            items={transcript}
            className="absolute inset-0"
            onOpenResource={openResource}
            activeResourceId={activeResourceId}
          />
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

      {showPanel ? (
        <div className="flex w-1/2 min-h-0 flex-col overflow-hidden">
          {panelResource ? (
            <LibraryResourceView
              resource={panelResource}
              size="half"
              onClose={closePanel}
            />
          ) : (
            <div className="flex min-h-0 flex-1 flex-col">
              <div className="flex h-12 shrink-0 items-center justify-between border-b border-border px-4">
                <p className="text-sm text-muted-foreground">
                  {isPanelPending ? "Opening…" : "Library"}
                </p>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 px-2 text-sm text-muted-foreground hover:text-foreground"
                  onClick={closePanel}
                >
                  Close
                </Button>
              </div>
              <div className="flex flex-1 items-center justify-center p-6">
                {panelError ? (
                  <p className="text-sm text-destructive">{panelError}</p>
                ) : (
                  <p className="text-sm text-muted-foreground">Loading…</p>
                )}
              </div>
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}
