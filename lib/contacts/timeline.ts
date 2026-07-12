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

export function formatTimelineKind(kind: models.TimelineEntryKind): string {
  switch (kind) {
    case "signal":
      return "Signal"
    case "task":
      return "Task"
    case "interaction":
      return "Interaction"
    default:
      return kind
  }
}

export function timelineEntryDetail(entry: models.ITimelineEntry): string | null {
  const data = entry.data
  if (!data || typeof data !== "object") return null

  if (typeof data.summary === "string" && data.summary.trim()) {
    return data.summary
  }
  if (typeof data.channel === "string" && data.channel.trim()) {
    return `Channel: ${data.channel}`
  }
  if (typeof data.type === "string" && data.type.trim()) {
    return data.type
  }
  if (typeof data.outcome === "string" && data.outcome.trim()) {
    return `Outcome: ${data.outcome}`
  }
  return null
}
