export function formatMessageTime(value: string) {
  const date = new Date(value)
  const now = new Date()
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)

  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    })
  }
  if (date.toDateString() === yesterday.toDateString()) {
    return "Yesterday"
  }
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" })
}

export type TimelineBlock = {
  channel: models.ConversationChannel
  entries: models.IConversationTimelineEntry[]
}

export function groupTimelineByChannel(
  entries: models.IConversationTimelineEntry[]
): TimelineBlock[] {
  const blocks: TimelineBlock[] = []
  for (const entry of entries) {
    const last = blocks[blocks.length - 1]
    if (last && last.channel === entry.channel) {
      last.entries.push(entry)
    } else {
      blocks.push({ channel: entry.channel, entries: [entry] })
    }
  }
  return blocks
}
