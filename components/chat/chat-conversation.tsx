"use client"

import { useEffect, useEffectEvent, useMemo, useRef, useState, useTransition } from "react"

import { ChatComposer } from "@/components/chat/chat-composer"
import { ChatThread } from "@/components/chat/chat-thread"
import { useChatSession } from "@/components/chat/chat-session"
import { Button } from "@/components/ui/button"
import { LibraryResourceView } from "@/components/library/library-resource-view"
import { cancelMessageAction } from "@/lib/chat/actions"
import { buildTranscript, isInFlight } from "@/lib/chat/active-path"
import {
  createdLibraryResourcesFromTranscript,
  type CreatedLibraryResource,
} from "@/lib/chat/created-resources"
import {
  libraryMutationsFromTranscript,
  mutationTouchesOpenResource,
} from "@/lib/chat/library-mutations"
import { loadLibraryResourceAction } from "@/lib/library/actions"
import type { LibraryResourcePayload } from "@/lib/library/resource"
import { cn } from "@/lib/utils"

function resourceKey(resource: CreatedLibraryResource): string {
  return `${resource.type}:${resource.id}`
}

export function ChatConversation({
  conversation: initialConversation,
  initialMessages,
  /** When false, skip binding props into the session (already live there). */
  bindSession = true,
}: {
  conversation: models.IConversation
  initialMessages: models.IMessage[]
  bindSession?: boolean
}) {
  const {
    session,
    openConversation,
    sendMessage,
    cancelStream,
    setSessionError,
    replaceSession,
  } = useChatSession()

  const [isPanelPending, startPanelTransition] = useTransition()
  const [isCancelPending, startCancelTransition] = useTransition()
  const [panelResource, setPanelResource] =
    useState<LibraryResourcePayload | null>(null)
  const [panelError, setPanelError] = useState<string | null>(null)
  const [activeResource, setActiveResource] =
    useState<CreatedLibraryResource | null>(null)
  const seenResourceKeysRef = useRef<Set<string> | null>(null)
  const seenMutationStepIdsRef = useRef<Set<string> | null>(null)
  const panelLoadGenerationRef = useRef(0)

  const onOpenConversation = useEffectEvent(
    (
      conversation: models.IConversation,
      messages: models.IMessage[]
    ) => {
      openConversation(conversation, messages)
    }
  )

  // Bind this route's SSR payload into the layout-owned session. A live first
  // turn already started on /chat wins over an empty messages list.
  // `bindSession` is mount-constant (page vs welcome preview) — omit from deps.
  useEffect(() => {
    if (!bindSession) return
    onOpenConversation(initialConversation, initialMessages)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- bindSession is mount-constant
  }, [initialConversation, initialMessages])

  const active =
    session?.conversation.id === initialConversation.id ? session : null
  const conversation = active?.conversation ?? initialConversation
  const messages = active?.messages ?? initialMessages
  const error = active?.error ?? null
  const isStreaming = active?.isStreaming ?? false

  const transcript = useMemo(
    () => buildTranscript(messages, conversation.current_leaf_message_id),
    [messages, conversation.current_leaf_message_id]
  )

  const createdResources = useMemo(
    () => createdLibraryResourcesFromTranscript(transcript),
    [transcript]
  )

  const streamingMessage = messages.find(
    (message) =>
      message.role === "assistant" &&
      isInFlight(message.status) &&
      !message.id.startsWith("optimistic-")
  )

  function loadPanelResource(
    resource: Pick<CreatedLibraryResource, "id" | "type">
  ) {
    const generation = ++panelLoadGenerationRef.current
    setPanelError(null)
    startPanelTransition(async () => {
      const result = await loadLibraryResourceAction(
        resource.id,
        resource.type
      )
      if (generation !== panelLoadGenerationRef.current) return
      if (result.error || !result.resource) {
        setPanelResource(null)
        setPanelError(result.error ?? "Could not open resource.")
        return
      }
      setPanelResource(result.resource)
      setPanelError(null)
    })
  }

  function openResource(resource: CreatedLibraryResource) {
    setActiveResource(resource)
    loadPanelResource(resource)
  }

  function closePanel() {
    panelLoadGenerationRef.current += 1
    setPanelResource(null)
    setPanelError(null)
    setActiveResource(null)
  }

  const onCreatedResource = useEffectEvent((resource: CreatedLibraryResource) => {
    openResource(resource)
  })

  // Background refresh: no sync setState (keeps current panel visible; ignores
  // failures so a transient error doesn't blank a working view).
  const onRefreshOpenResource = useEffectEvent(
    (resource: Pick<CreatedLibraryResource, "id" | "type">) => {
      const generation = ++panelLoadGenerationRef.current
      void (async () => {
        const result = await loadLibraryResourceAction(
          resource.id,
          resource.type
        )
        if (generation !== panelLoadGenerationRef.current) return
        if (result.error || !result.resource) return
        setPanelResource(result.resource)
      })()
    }
  )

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

  // Keep the open half-panel in sync when the agent appends/updates list items.
  useEffect(() => {
    const mutations = libraryMutationsFromTranscript(transcript)

    if (seenMutationStepIdsRef.current === null) {
      seenMutationStepIdsRef.current = new Set(
        mutations.map((mutation) => mutation.stepId)
      )
      return
    }

    if (!activeResource) {
      for (const mutation of mutations) {
        seenMutationStepIdsRef.current.add(mutation.stepId)
      }
      return
    }

    const openItemIds =
      panelResource?.kind === "list"
        ? new Set(panelResource.items.map((item) => item.id))
        : undefined

    let shouldRefresh = false
    for (const mutation of mutations) {
      if (seenMutationStepIdsRef.current.has(mutation.stepId)) continue
      seenMutationStepIdsRef.current.add(mutation.stepId)
      if (
        mutationTouchesOpenResource(
          mutation,
          { type: activeResource.type, id: activeResource.id },
          openItemIds
        )
      ) {
        shouldRefresh = true
      }
    }

    if (!shouldRefresh) return
    onRefreshOpenResource(activeResource)
  }, [transcript, activeResource, panelResource])

  function handleSubmit(value: string) {
    setSessionError(null)
    void sendMessage(value)
  }

  function handleCancel() {
    setSessionError(null)
    // Always abort the local stream first — an assistant row may not exist
    // yet (still waiting for the first SSE event), in which case there is
    // nothing to tell the API to cancel, but the client-side fetch still
    // needs to stop.
    cancelStream()
    if (!streamingMessage) return
    startCancelTransition(async () => {
      const result = await cancelMessageAction(
        streamingMessage.id,
        conversation.id
      )
      if (result.error) {
        setSessionError(result.error)
        return
      }
      if (result.conversation && result.messages) {
        replaceSession(result.conversation, result.messages)
      }
    })
  }

  const showPanel = Boolean(panelResource) || isPanelPending || Boolean(panelError)
  const composerBusy = isStreaming || isCancelPending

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
            activeResourceId={activeResource?.id ?? null}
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
              isStopping={isCancelPending}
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
