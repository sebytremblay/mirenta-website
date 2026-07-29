/** Walk `parent_message_id` from leaf → root; return root → leaf order. */
export function activePath(
  messages: models.IMessage[],
  leafId: string | null
): models.IMessage[] {
  const byId = new Map(messages.map((message) => [message.id, message]))
  const path: models.IMessage[] = []
  let current = leafId

  while (current && byId.has(current)) {
    const message = byId.get(current)!
    path.push(message)
    current = message.parent_message_id
  }

  path.reverse()
  return path
}

export function messageText(message: models.IMessage): string {
  if (message.text_content) return message.text_content
  return message.content
    .filter((part): part is models.IMessageTextPart => part.type === "text")
    .map((part) => part.text)
    .join("\n")
}

/** Active-path messages suitable for the chat bubble UI. */
export function displayMessages(
  messages: models.IMessage[],
  leafId: string | null
): models.IMessage[] {
  return activePath(messages, leafId).filter((message) => {
    if (message.role === "user") return true
    if (message.role !== "assistant") return false

    const text = messageText(message).trim()
    if (text) return true

    // Keep empty in-flight assistants so the UI can show a typing state.
    return (
      message.status === "pending" ||
      message.status === "streaming" ||
      message.status === "error" ||
      message.status === "cancelled"
    )
  })
}

export function isInFlight(status: models.MessageStatus): boolean {
  return status === "pending" || status === "streaming"
}
