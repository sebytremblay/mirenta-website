/** Walk parents from the current leaf to reconstruct the active branch. */
export function activePath(
  messages: models.IMessage[],
  leafId: string | null
): models.IMessage[] {
  if (messages.length === 0) return []

  const byId = new Map(messages.map((message) => [message.id, message]))
  const newest = [...messages].sort(
    (a, b) =>
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  )[0]
  let current: models.IMessage | undefined =
    (leafId ? byId.get(leafId) : undefined) ?? newest

  const path: models.IMessage[] = []
  const seen = new Set<string>()

  while (current && !seen.has(current.id)) {
    seen.add(current.id)
    path.push(current)
    current = current.parent_message_id
      ? byId.get(current.parent_message_id)
      : undefined
  }

  return path.reverse()
}

export function messageText(message: models.IMessage): string {
  if (message.text_content) return message.text_content
  return message.content
    .filter((part): part is models.IMessageTextPart => part.type === "text")
    .map((part) => part.text)
    .join("\n")
}

export function isInFlightStatus(status: models.MessageStatus): boolean {
  return status === "pending" || status === "streaming"
}

/** Messages shown in the ChatGPT-style transcript (skip tool/system nodes). */
export function visibleTranscript(
  messages: models.IMessage[]
): models.IMessage[] {
  return messages.filter((message) => {
    if (message.role === "user") return true
    if (message.role !== "assistant") return false
    const text = messageText(message).trim()
    if (text) return true
    return isInFlightStatus(message.status) || message.status === "error"
  })
}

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
