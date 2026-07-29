import {
  isInFlight,
  messageText,
} from "@/lib/chat/active-path"
import type { ChatSseEvent } from "@/lib/chat/sse"

export function upsertMessage(
  messages: models.IMessage[],
  next: models.IMessage
): models.IMessage[] {
  const index = messages.findIndex((message) => message.id === next.id)
  if (index === -1) return [...messages, next]
  const copy = [...messages]
  copy[index] = next
  return copy
}

function isIntermediateMessage(message: models.IMessage): boolean {
  return (
    message.role === "tool" ||
    (message.role === "assistant" &&
      Array.isArray(message.content) &&
      message.content.some(
        (part) =>
          part &&
          typeof part === "object" &&
          "type" in part &&
          part.type === "tool_call"
      ) &&
      !messageText(message).trim() &&
      !isInFlight(message.status))
  )
}

function appendToken(
  message: models.IMessage,
  text: string
): models.IMessage {
  const nextText = `${messageText(message)}${text}`
  const content = message.content.filter(
    (part) => !(part && typeof part === "object" && part.type === "text")
  )
  return {
    ...message,
    status: message.status === "pending" ? "streaming" : message.status,
    text_content: nextText,
    content: [...content, { type: "text", text: nextText }],
    updated_at: new Date().toISOString(),
  }
}

function errorText(event: Extract<ChatSseEvent, { type: "error" }>): string {
  if (typeof event.message === "string" && event.message.trim()) {
    return event.message
  }
  if (typeof event.detail === "string" && event.detail.trim()) {
    return event.detail
  }
  if (typeof event.error === "string" && event.error.trim()) {
    return event.error
  }
  if (event.error && typeof event.error === "object") {
    try {
      return JSON.stringify(event.error)
    } catch {
      /* fall through */
    }
  }
  return "Something went wrong"
}

export type ChatSseState = {
  conversation: models.IConversation
  messages: models.IMessage[]
  error: string | null
  /** Set when the stream reports a terminal `done` / `cancelled` / `error`. */
  finished: boolean
  assistantMessageId: string | null
}

export function applyChatSseEvent(
  state: ChatSseState,
  event: ChatSseEvent,
  options?: { optimisticUserId?: string | null }
): ChatSseState {
  const optimisticUserId = options?.optimisticUserId ?? null

  switch (event.type) {
    case "user_message": {
      let messages = upsertMessage(state.messages, event.message)
      if (optimisticUserId) {
        messages = messages.filter((message) => message.id !== optimisticUserId)
      }
      return {
        ...state,
        messages,
        conversation: {
          ...state.conversation,
          current_leaf_message_id: event.message.id,
          last_message_at: event.message.created_at,
        },
      }
    }

    case "assistant_message": {
      const messages = upsertMessage(state.messages, event.message)
      const next: ChatSseState = {
        ...state,
        messages,
        assistantMessageId: event.message.id,
      }
      if (!isIntermediateMessage(event.message)) {
        next.conversation = {
          ...state.conversation,
          current_leaf_message_id: event.message.id,
          last_message_at: event.message.created_at,
        }
      }
      return next
    }

    case "token": {
      const index = state.messages.findIndex(
        (message) => message.id === event.message_id
      )
      if (index === -1) return state
      const messages = [...state.messages]
      messages[index] = appendToken(messages[index], event.text)
      return {
        ...state,
        messages,
        conversation: {
          ...state.conversation,
          current_leaf_message_id: event.message_id,
        },
        assistantMessageId: event.message_id,
      }
    }

    case "assistant_tool_calls": {
      return {
        ...state,
        messages: upsertMessage(state.messages, event.message),
      }
    }

    case "tool_results": {
      let messages = state.messages
      const rows = [
        ...(event.messages ?? []),
        ...(event.message ? [event.message] : []),
      ]
      for (const row of rows) {
        messages = upsertMessage(messages, row)
      }
      return { ...state, messages }
    }

    case "done": {
      let messages = state.messages
      if (event.message) {
        messages = upsertMessage(messages, event.message)
      } else {
        const index = messages.findIndex(
          (message) => message.id === event.message_id
        )
        if (index !== -1) {
          const copy = [...messages]
          copy[index] = {
            ...copy[index],
            status: "complete",
            updated_at: new Date().toISOString(),
          }
          messages = copy
        }
      }
      return {
        ...state,
        messages,
        finished: true,
        assistantMessageId: event.message_id,
        conversation: {
          ...state.conversation,
          current_leaf_message_id: event.message_id,
        },
      }
    }

    case "title": {
      if (event.conversation) {
        return { ...state, conversation: event.conversation }
      }
      return {
        ...state,
        conversation: {
          ...state.conversation,
          title: event.title,
          title_is_auto: true,
        },
      }
    }

    case "cancelled": {
      let messages = state.messages
      if (event.message) {
        messages = upsertMessage(messages, event.message)
      } else {
        const index = messages.findIndex(
          (message) => message.id === event.message_id
        )
        if (index !== -1) {
          const copy = [...messages]
          copy[index] = {
            ...copy[index],
            status: "cancelled",
            updated_at: new Date().toISOString(),
          }
          messages = copy
        }
      }
      return {
        ...state,
        messages,
        finished: true,
        assistantMessageId: event.message_id,
      }
    }

    case "error": {
      const messageRow = asMessageRow(event.message)
      let messages = state.messages
      if (messageRow) {
        messages = upsertMessage(messages, messageRow)
      } else if (event.message_id) {
        const index = messages.findIndex(
          (message) => message.id === event.message_id
        )
        if (index !== -1) {
          const copy = [...messages]
          copy[index] = {
            ...copy[index],
            status: "error",
            error: { message: errorText(event) },
            updated_at: new Date().toISOString(),
          }
          messages = copy
        }
      }
      return {
        ...state,
        messages,
        finished: true,
        error: errorText(event),
      }
    }

    default:
      return state
  }
}

function asMessageRow(value: unknown): models.IMessage | null {
  if (
    value &&
    typeof value === "object" &&
    "id" in value &&
    typeof (value as { id: unknown }).id === "string"
  ) {
    return value as models.IMessage
  }
  return null
}
