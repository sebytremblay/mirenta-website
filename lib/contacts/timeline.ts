export function formatMessageTime(value: string) {
  const date = new Date(value);
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);

  if (date.toDateString() === now.toDateString()) {
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
  }
  if (date.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  }
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function formatTimelineKind(kind: models.TimelineEntryKind): string {
  switch (kind) {
    case "signal":
      return "Signal";
    case "task":
      return "Task";
    case "interaction":
      return "Interaction";
    default:
      return kind;
  }
}

export function timelineEntryDetail(
  entry: models.ITimelineEntry,
): string | null {
  const data = entry.data;
  if (!data || typeof data !== "object") return null;

  if (typeof data.summary === "string" && data.summary.trim()) {
    return data.summary;
  }
  if (typeof data.channel === "string" && data.channel.trim()) {
    return `Channel: ${data.channel}`;
  }
  if (typeof data.type === "string" && data.type.trim()) {
    return data.type;
  }
  if (typeof data.outcome === "string" && data.outcome.trim()) {
    return `Outcome: ${data.outcome}`;
  }
  return null;
}

function normalizeRole(role: unknown): models.MessageRole | null {
  if (typeof role !== "string") return null;
  const normalized = role.toLowerCase();
  if (
    normalized === "ai" ||
    normalized === "assistant" ||
    normalized === "agent"
  ) {
    return "ai";
  }
  if (
    normalized === "human" ||
    normalized === "user" ||
    normalized === "contact"
  ) {
    return "human";
  }
  return null;
}

function extractTextFromBlocks(blocks: unknown[]): string | null {
  const texts: string[] = [];
  for (const block of blocks) {
    if (!block || typeof block !== "object") continue;
    const record = block as Record<string, unknown>;
    if (
      record.type === "text" &&
      typeof record.text === "string" &&
      record.text.trim()
    ) {
      texts.push(record.text.trim());
    } else if (typeof record.content === "string" && record.content.trim()) {
      texts.push(record.content.trim());
    }
  }
  return texts.length > 0 ? texts.join("\n") : null;
}

/** Pull readable text out of plain strings or provider content-block payloads. */
export function extractTranscriptContent(content: unknown): string {
  if (content == null) return "";

  if (Array.isArray(content)) {
    return extractTextFromBlocks(content) ?? "";
  }

  if (typeof content === "object") {
    const record = content as Record<string, unknown>;
    if (typeof record.text === "string") return record.text;
    if (typeof record.content === "string") {
      return extractTranscriptContent(record.content);
    }
    return "";
  }

  if (typeof content !== "string") return String(content);

  const trimmed = content.trim();
  if (!trimmed) return "";

  if (trimmed.startsWith("[") || trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      const fromJson = extractTranscriptContent(parsed);
      if (fromJson) return fromJson;
    } catch {
      // Voice transcripts sometimes store Python-style content-block reprs.
      const matches = [
        ...trimmed.matchAll(/['"]text['"]\s*:\s*['"]((?:\\.|[^'\\])*)['"]/g),
      ];
      if (matches.length > 0) {
        return matches
          .map((match) => match[1].replace(/\\'/g, "'").replace(/\\"/g, '"'))
          .join("\n");
      }
    }
  }

  return content;
}

export function parseTranscript(raw: unknown): models.IMessage[] {
  if (!Array.isArray(raw)) return [];

  const messages: models.IMessage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const role = normalizeRole(record.role);
    if (!role) continue;
    const text = extractTranscriptContent(record.content);
    if (!text) continue;
    messages.push({ role, content: text });
  }
  return messages;
}

export function timelineEntryTranscript(
  entry: models.ITimelineEntry,
): models.IMessage[] {
  if (entry.kind !== "interaction") return [];
  const data = entry.data;
  if (!data || typeof data !== "object") return [];
  return parseTranscript(data.transcript);
}
