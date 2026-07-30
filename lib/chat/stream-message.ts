import { applyChatSseEvent, type ChatSseState } from "@/lib/chat/apply-sse-event"
import { readChatSseStream } from "@/lib/chat/sse"
import { formatApiErrorDetail } from "@/lib/utils"

export type StreamMessageHandlers = {
  onState: (state: ChatSseState) => void
  signal?: AbortSignal
  optimisticUserId?: string | null
}

/** True for fetch/stream aborts (unmount, Strict Mode remount, user navigation). */
export function isAbortError(error: unknown): boolean {
  if (error instanceof DOMException && error.name === "AbortError") return true
  if (error instanceof Error && error.name === "AbortError") return true
  return false
}

/**
 * POST a user turn via the same-origin SSE proxy and fold events into chat state.
 * Intentional aborts resolve with the last known state (no thrown error).
 */
export async function streamChatMessage(
  conversationId: string,
  content: string,
  initial: ChatSseState,
  handlers: StreamMessageHandlers
): Promise<ChatSseState> {
  let state = initial
  handlers.onState(state)

  try {
    const response = await fetch(
      `/api/conversations/${conversationId}/messages`,
      {
        method: "POST",
        headers: {
          Accept: "text/event-stream",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ content }),
        signal: handlers.signal,
        cache: "no-store",
      }
    )

    if (!response.ok) {
      let detail = `Request failed with status ${response.status}`
      try {
        const data: unknown = await response.json()
        const formatted = formatApiErrorDetail(data)
        if (formatted) detail = formatted
      } catch {
        /* keep default */
      }
      state = { ...state, error: detail, finished: true }
      handlers.onState(state)
      return state
    }

    if (!response.body) {
      state = {
        ...state,
        error: "No response body from chat stream",
        finished: true,
      }
      handlers.onState(state)
      return state
    }

    for await (const event of readChatSseStream(response.body)) {
      state = applyChatSseEvent(state, event, {
        optimisticUserId: handlers.optimisticUserId,
      })
      handlers.onState(state)
      if (state.finished) break
    }
  } catch (error) {
    if (handlers.signal?.aborted || isAbortError(error)) {
      return state
    }
    const message =
      error instanceof Error ? error.message : "Chat stream failed"
    state = { ...state, error: message, finished: true }
    handlers.onState(state)
  }

  return state
}
