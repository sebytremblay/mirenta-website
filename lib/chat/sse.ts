/** SSE event shapes from POST /conversations/{id}/messages (mirenta-api). */

export type ChatSseEvent =
  | { type: "user_message"; message: models.IMessage }
  | { type: "assistant_message"; message: models.IMessage }
  | { type: "token"; text: string; message_id: string }
  | { type: "assistant_tool_calls"; message: models.IMessage }
  | {
      type: "tool_results"
      message?: models.IMessage
      messages?: models.IMessage[]
    }
  | {
      type: "done"
      message_id: string
      message?: models.IMessage
    }
  | {
      type: "title"
      title: string
      conversation_id?: string
      conversation?: models.IConversation
    }
  | {
      type: "cancelled"
      message_id: string
      message?: models.IMessage
    }
  | {
      type: "error"
      message?: string | models.IMessage
      error?: string | models.Json
      detail?: string
      message_id?: string
    }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function asMessage(value: unknown): models.IMessage | null {
  if (!isRecord(value) || typeof value.id !== "string") return null
  return value as unknown as models.IMessage
}

/** Parse one `data:` JSON payload into a typed chat SSE event. */
export function parseChatSseData(raw: string): ChatSseEvent | null {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }
  if (!isRecord(data) || typeof data.type !== "string") return null

  switch (data.type) {
    case "user_message":
    case "assistant_message":
    case "assistant_tool_calls": {
      const message = asMessage(data.message)
      if (!message) return null
      return { type: data.type, message }
    }
    case "token": {
      if (typeof data.text !== "string" || typeof data.message_id !== "string") {
        return null
      }
      return {
        type: "token",
        text: data.text,
        message_id: data.message_id,
      }
    }
    case "tool_results": {
      const message = asMessage(data.message)
      const messages = Array.isArray(data.messages)
        ? data.messages
            .map(asMessage)
            .filter((row): row is models.IMessage => row != null)
        : undefined
      if (!message && (!messages || messages.length === 0)) return null
      return {
        type: "tool_results",
        ...(message ? { message } : {}),
        ...(messages ? { messages } : {}),
      }
    }
    case "done":
    case "cancelled": {
      if (typeof data.message_id !== "string") return null
      const message = asMessage(data.message)
      return {
        type: data.type,
        message_id: data.message_id,
        ...(message ? { message } : {}),
      }
    }
    case "title": {
      if (typeof data.title !== "string") return null
      const conversation = isRecord(data.conversation)
        ? (data.conversation as unknown as models.IConversation)
        : undefined
      return {
        type: "title",
        title: data.title,
        ...(typeof data.conversation_id === "string"
          ? { conversation_id: data.conversation_id }
          : {}),
        ...(conversation ? { conversation } : {}),
      }
    }
    case "error": {
      return {
        type: "error",
        ...(typeof data.message === "string" || isRecord(data.message)
          ? { message: data.message as string | models.IMessage }
          : {}),
        ...(data.error !== undefined
          ? { error: data.error as string | models.Json }
          : {}),
        ...(typeof data.detail === "string" ? { detail: data.detail } : {}),
        ...(typeof data.message_id === "string"
          ? { message_id: data.message_id }
          : {}),
      }
    }
    default:
      return null
  }
}

/**
 * Read an SSE `text/event-stream` body and yield parsed chat events.
 * Ignores comments / unknown frames; stops when the stream ends.
 */
export async function* readChatSseStream(
  body: ReadableStream<Uint8Array>
): AsyncGenerator<ChatSseEvent> {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ""

  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      // Normalize line endings — sse-starlette (the FastAPI backend's SSE
      // library) defaults to "\r\n" separators, not bare "\n".
      buffer = buffer.replace(/\r\n/g, "\n").replace(/\r/g, "\n")

      // SSE events are separated by a blank line.
      let separator = buffer.indexOf("\n\n")
      while (separator !== -1) {
        const frame = buffer.slice(0, separator)
        buffer = buffer.slice(separator + 2)

        const dataLines: string[] = []
        for (const line of frame.split("\n")) {
          if (line.startsWith("data:")) {
            dataLines.push(line.slice(5).trimStart())
          }
        }
        if (dataLines.length > 0) {
          const event = parseChatSseData(dataLines.join("\n"))
          if (event) yield event
        }

        separator = buffer.indexOf("\n\n")
      }
    }

    // Flush a trailing frame without the final blank line.
    if (buffer.trim()) {
      const dataLines: string[] = []
      for (const line of buffer.split("\n")) {
        if (line.startsWith("data:")) {
          dataLines.push(line.slice(5).trimStart())
        }
      }
      if (dataLines.length > 0) {
        const event = parseChatSseData(dataLines.join("\n"))
        if (event) yield event
      }
    }
  } finally {
    reader.releaseLock()
  }
}
