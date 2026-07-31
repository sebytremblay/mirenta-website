"use client"

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { useRouter } from "next/navigation"

import {
  refreshConversationAction,
  revalidateChatAction,
  startChatAction,
  trackMessageSentAction,
} from "@/lib/chat/actions"
import { isInFlight } from "@/lib/chat/active-path"
import type { ChatSseState } from "@/lib/chat/apply-sse-event"
import { isAbortError, streamChatMessage } from "@/lib/chat/stream-message"

/** Cadence + ceiling for rehydrating a turn that outlived its tab. */
const RESUME_POLL_INTERVAL_MS = 3000
const RESUME_POLL_TIMEOUT_MS = 10 * 60 * 1000

type ChatSessionState = {
  conversation: models.IConversation
  messages: models.IMessage[]
  error: string | null
  isStreaming: boolean
}

/** An assistant row the server still owns — not our own optimistic stand-in. */
function serverSideInFlightId(session: ChatSessionState | null): string | null {
  if (!session || session.isStreaming) return null
  const message = session.messages.find(
    (row) =>
      row.role === "assistant" &&
      isInFlight(row.status) &&
      !row.id.startsWith("optimistic-") &&
      !row.id.startsWith("pending-steps:")
  )
  return message?.id ?? null
}

type ChatSessionContextValue = {
  session: ChatSessionState | null
  /** Create a thread, start streaming the first turn, then navigate to it. */
  startNewChat: (content: string) => Promise<string | null>
  /** Bind the open /chat/[id] page to session state (SSR hydrate or keep live). */
  openConversation: (
    conversation: models.IConversation,
    messages: models.IMessage[]
  ) => void
  sendMessage: (content: string) => Promise<void>
  cancelStream: () => void
  clearSession: () => void
  setSessionError: (error: string | null) => void
  replaceSession: (
    conversation: models.IConversation,
    messages: models.IMessage[]
  ) => void
}

const ChatSessionContext = createContext<ChatSessionContextValue | null>(null)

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

export function ChatSessionProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const router = useRouter()
  const [session, setSession] = useState<ChatSessionState | null>(null)
  const sessionRef = useRef(session)
  const abortRef = useRef<AbortController | null>(null)
  const trackedAssistantRef = useRef<string | null>(null)

  useEffect(() => {
    sessionRef.current = session
  }, [session])

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
      abortRef.current = null
    }
  }, [])

  const applySseState = useCallback((next: ChatSseState) => {
    setSession({
      conversation: next.conversation,
      messages: next.messages,
      error: next.error,
      isStreaming: !next.finished,
    })
  }, [])

  const runStream = useCallback(
    async (
      conversation: models.IConversation,
      content: string,
      messages: models.IMessage[],
      optimisticId: string
    ) => {
      abortRef.current?.abort()
      const abort = new AbortController()
      abortRef.current = abort
      trackedAssistantRef.current = null

      // Point the leaf at the optimistic message so buildTranscript (which
      // walks parent pointers from current_leaf_message_id) shows it right
      // away, instead of waiting for the real `user_message` SSE event.
      const optimisticConversation: models.IConversation = {
        ...conversation,
        current_leaf_message_id: optimisticId,
      }

      const initial: ChatSseState = {
        conversation: optimisticConversation,
        messages,
        error: null,
        finished: false,
        assistantMessageId: null,
      }

      setSession({
        conversation: optimisticConversation,
        messages,
        error: null,
        isStreaming: true,
      })

      try {
        const finalState = await streamChatMessage(
          conversation.id,
          content,
          initial,
          {
            signal: abort.signal,
            optimisticUserId: optimisticId,
            onState: (next) => {
              applySseState(next)
              // Only track once, on the terminal event — intermediate
              // `assistant_message` events (tool-call rounds) also carry an
              // assistantMessageId and would otherwise double/triple-fire this.
              if (
                next.finished &&
                next.assistantMessageId &&
                trackedAssistantRef.current !== next.assistantMessageId
              ) {
                trackedAssistantRef.current = next.assistantMessageId
                void trackMessageSentAction(
                  conversation.id,
                  next.assistantMessageId
                )
              }
            },
          }
        )

        if (abort.signal.aborted) return

        setSession({
          conversation: finalState.conversation,
          messages: finalState.messages,
          error: finalState.error,
          isStreaming: false,
        })
        void revalidateChatAction(conversation.id)
      } catch (error) {
        if (abort.signal.aborted || isAbortError(error)) return
        setSession((current) =>
          current && current.conversation.id === conversation.id
            ? {
                ...current,
                error:
                  error instanceof Error ? error.message : "Chat stream failed",
                isStreaming: false,
              }
            : current
        )
      } finally {
        if (abortRef.current === abort) {
          abortRef.current = null
        }
      }
    },
    [applySseState]
  )

  const startNewChat = useCallback(
    async (content: string): Promise<string | null> => {
      const trimmed = content.trim()
      if (!trimmed) return "Message cannot be empty"

      const result = await startChatAction()
      if (result.error || !result.conversation) {
        return result.error ?? "Could not start chat"
      }

      const conversation = result.conversation
      const optimistic = optimisticUserMessage(
        conversation.id,
        conversation.organization_id,
        trimmed,
        conversation.current_leaf_message_id
      )

      // Start the stream in the layout-owned session before navigating so
      // /chat → /chat/[id] does not abort the turn.
      void runStream(conversation, trimmed, [optimistic], optimistic.id)
      router.replace(`/chat/${conversation.id}`)
      return null
    },
    [router, runStream]
  )

  const openConversation = useCallback(
    (
      conversation: models.IConversation,
      messages: models.IMessage[]
    ) => {
      setSession((current) => {
        if (current?.conversation.id === conversation.id) {
          // Keep an in-flight first turn (or any newer local tree) over empty SSR.
          // Return the same reference so React bails out — welcome renders this
          // component with session props, so a new object here would retrigger
          // the hydrate effect forever.
          if (
            current.isStreaming ||
            current.messages.length > messages.length
          ) {
            return current
          }
          if (
            current.conversation === conversation &&
            current.messages === messages &&
            current.error === null &&
            !current.isStreaming
          ) {
            return current
          }
          return {
            conversation,
            messages,
            error: null,
            isStreaming: false,
          }
        }

        abortRef.current?.abort()
        abortRef.current = null
        return {
          conversation,
          messages,
          error: null,
          isStreaming: false,
        }
      })
    },
    []
  )

  const sendMessage = useCallback(
    async (content: string) => {
      const trimmed = content.trim()
      const current = sessionRef.current
      if (!trimmed || !current) return
      if (current.isStreaming) return

      const optimistic = optimisticUserMessage(
        current.conversation.id,
        current.conversation.organization_id,
        trimmed,
        current.conversation.current_leaf_message_id
      )
      await runStream(
        current.conversation,
        trimmed,
        [...current.messages, optimistic],
        optimistic.id
      )
    },
    [runStream]
  )

  const cancelStream = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setSession((current) => {
      if (!current) return current
      // Keep whatever streamed before the stop. Flipping the row to
      // `cancelled` (rather than leaving it `streaming`) stops the caret and
      // preserves the partial answer, which is what the API persists too.
      const messages = current.messages.map((message) =>
        message.role === "assistant" && isInFlight(message.status)
          ? {
              ...message,
              status: "cancelled" as models.MessageStatus,
              updated_at: new Date().toISOString(),
            }
          : message
      )
      return { ...current, messages, isStreaming: false }
    })
  }, [])

  const clearSession = useCallback(() => {
    abortRef.current?.abort()
    abortRef.current = null
    setSession(null)
  }, [])

  const setSessionError = useCallback((error: string | null) => {
    setSession((current) => (current ? { ...current, error } : current))
  }, [])

  const replaceSession = useCallback(
    (conversation: models.IConversation, messages: models.IMessage[]) => {
      setSession({
        conversation,
        messages,
        error: null,
        isStreaming: false,
      })
    },
    []
  )

  // Resume after a reload. A turn started in another tab (or before a refresh)
  // keeps running on the API, but its SSE generator is gone — poll the row
  // until it leaves `pending`/`streaming` so the user sees the answer land
  // instead of a permanently truncated bubble.
  const conversationId = session?.conversation.id ?? null
  const resumeMessageId = serverSideInFlightId(session)

  useEffect(() => {
    if (!conversationId || !resumeMessageId) return

    let stopped = false
    const startedAt = Date.now()

    const poll = async () => {
      const result = await refreshConversationAction(conversationId)
      if (stopped || result.error || !result.conversation || !result.messages) {
        return
      }
      setSession((current) => {
        // A live stream started while the request was in flight — it is the
        // fresher source of truth, so leave it alone.
        if (!current || current.isStreaming) return current
        if (current.conversation.id !== result.conversation!.id) return current
        return {
          conversation: result.conversation!,
          messages: result.messages!,
          error: current.error,
          isStreaming: false,
        }
      })
    }

    const timer = setInterval(() => {
      if (Date.now() - startedAt > RESUME_POLL_TIMEOUT_MS) {
        clearInterval(timer)
        return
      }
      void poll()
    }, RESUME_POLL_INTERVAL_MS)

    return () => {
      stopped = true
      clearInterval(timer)
    }
  }, [conversationId, resumeMessageId])

  const value = useMemo(
    () => ({
      session,
      startNewChat,
      openConversation,
      sendMessage,
      cancelStream,
      clearSession,
      setSessionError,
      replaceSession,
    }),
    [
      session,
      startNewChat,
      openConversation,
      sendMessage,
      cancelStream,
      clearSession,
      setSessionError,
      replaceSession,
    ]
  )

  return (
    <ChatSessionContext.Provider value={value}>
      {children}
    </ChatSessionContext.Provider>
  )
}

export function useChatSession(): ChatSessionContextValue {
  const value = useContext(ChatSessionContext)
  if (!value) {
    throw new Error("useChatSession must be used within ChatSessionProvider")
  }
  return value
}
