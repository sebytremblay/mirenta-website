"use client"

import {
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  useTransition,
} from "react"

import { ChatComposer } from "@/components/chat/chat-composer"
import { ChatThread } from "@/components/chat/chat-thread"
import { Button } from "@/components/ui/button"
import { LibraryResourceView } from "@/components/library/library-resource-view"
import {
  cancelMessageAction,
  revalidateChatAction,
  trackMessageSentAction,
} from "@/lib/chat/actions"
import { buildTranscript, isInFlight } from "@/lib/chat/active-path"
import type { ChatSseState } from "@/lib/chat/apply-sse-event"
import {
  createdLibraryResourcesFromTranscript,
  type CreatedLibraryResource,
} from "@/lib/chat/created-resources"
import { PENDING_CHAT_MESSAGE_KEY } from "@/lib/chat/pending-message"
import { streamChatMessage } from "@/lib/chat/stream-message"
import { loadLibraryResourceAction } from "@/lib/library/actions"
import type { LibraryResourcePayload } from "@/lib/library/resource"
import { cn } from "@/lib/utils"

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
  const [isStreaming, setIsStreaming] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [isPanelPending, startPanelTransition] = useTransition()
  const [panelResource, setPanelResource] =
    useState<LibraryResourcePayload | null>(null)
  const [panelError, setPanelError] = useState<string | null>(null)
  const [activeResourceId, setActiveResourceId] = useState<string | null>(null)
  const optimisticIdRef = useRef<string | null>(null)
  const streamAbortRef = useRef<AbortController | null>(null)
  const trackedAssistantRef = useRef<string | null>(null)
  const pendingKickoffRef = useRef(false)
  const conversationRef = useRef(conversation)
  const messagesRef = useRef(messages)
  const seenResourceKeysRef = useRef<Set<string> | null>(null)
  const [serverSnapshot, setServerSnapshot] = useState({
    conversation: initialConversation,
    messages: initialMessages,
  })

  useEffect(() => {
    conversationRef.current = conversation
    messagesRef.current = messages
  }, [conversation, messages])

  if (
    initialConversation !== serverSnapshot.conversation ||
    initialMessages !== serverSnapshot.messages
  ) {
    setServerSnapshot({
      conversation: initialConversation,
      messages: initialMessages,
    })
    // Don't clobber an in-flight SSE turn when RSC refreshes.
    if (!isStreaming) {
      setConversation(initialConversation)
      setMessages(initialMessages)
    }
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

  async function startStream(value: string) {
    if (streamAbortRef.current) return

    setError(null)
    const currentConversation = conversationRef.current
    const parentId = currentConversation.current_leaf_message_id
    const optimistic = optimisticUserMessage(
      currentConversation.id,
      currentConversation.organization_id,
      value,
      parentId
    )
    optimisticIdRef.current = optimistic.id
    const withOptimistic = [...messagesRef.current, optimistic]
    setMessages(withOptimistic)
    setIsStreaming(true)

    const abort = new AbortController()
    streamAbortRef.current = abort
    trackedAssistantRef.current = null

    const initial: ChatSseState = {
      conversation: currentConversation,
      messages: withOptimistic,
      error: null,
      finished: false,
      assistantMessageId: null,
    }

    try {
      const finalState = await streamChatMessage(
        currentConversation.id,
        value,
        initial,
        {
          signal: abort.signal,
          optimisticUserId: optimistic.id,
          onState: (next) => {
            setConversation(next.conversation)
            setMessages(next.messages)
            if (next.error) setError(next.error)

            if (
              next.assistantMessageId &&
              trackedAssistantRef.current !== next.assistantMessageId
            ) {
              trackedAssistantRef.current = next.assistantMessageId
              void trackMessageSentAction(
                currentConversation.id,
                next.assistantMessageId
              )
            }
          },
        }
      )

      setConversation(finalState.conversation)
      setMessages(finalState.messages)
      if (finalState.error) setError(finalState.error)
      void revalidateChatAction(currentConversation.id)
    } finally {
      optimisticIdRef.current = null
      streamAbortRef.current = null
      setIsStreaming(false)
    }
  }

  const kickoffPendingMessage = useEffectEvent((pending: string) => {
    void startStream(pending)
  })

  // First message from /chat welcome: hand off via sessionStorage, then stream.
  useEffect(() => {
    if (pendingKickoffRef.current) return
    if (initialMessages.length > 0) return

    let pending: string | null = null
    try {
      pending = sessionStorage.getItem(
        PENDING_CHAT_MESSAGE_KEY(conversation.id)
      )
      if (pending) {
        sessionStorage.removeItem(PENDING_CHAT_MESSAGE_KEY(conversation.id))
      }
    } catch {
      pending = null
    }

    if (!pending?.trim()) return
    pendingKickoffRef.current = true
    kickoffPendingMessage(pending.trim())
  }, [conversation.id, initialMessages.length])

  useEffect(() => {
    return () => {
      streamAbortRef.current?.abort()
    }
  }, [])

  function handleSubmit(value: string) {
    void startStream(value)
  }

  function handleCancel() {
    if (!streamingMessage) return
    setError(null)
    // Prefer explicit cancel endpoint so the backend marks the row cancelled;
    // aborting the fetch alone does not cancel the turn (API keeps going).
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
  const composerBusy = isStreaming || isPending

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
              disabled={composerBusy}
              isStreaming={Boolean(streamingMessage) || isStreaming}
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
