import {
  planFromToolCalls,
  PLAN_TOOL_NAME,
  type PlanItem,
} from "@/lib/chat/plan"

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

export function isInFlight(status: models.MessageStatus): boolean {
  return status === "pending" || status === "streaming"
}

function toolCallParts(
  message: models.IMessage
): models.IMessageToolCallPart[] {
  return message.content.filter(
    (part): part is models.IMessageToolCallPart => part.type === "tool_call"
  )
}

function toolResultParts(
  message: models.IMessage
): models.IMessageToolResultPart[] {
  return message.content.filter(
    (part): part is models.IMessageToolResultPart => part.type === "tool_result"
  )
}

/**
 * Agent scratchpad tools. These operate on turn-scoped graph state, not on
 * anything the user can open afterwards, so they all collapse into one generic
 * step instead of being itemized. Their arguments are never previewed — a
 * `write_file` call carries the entire file body on the wire.
 */
const SCRATCHPAD_TOOLS = new Set([
  "write_file",
  "read_file",
  "edit_file",
  "delete",
  "ls",
  "glob",
  "grep",
])

/** Research delegation to a subagent — the one long-running step. */
const DELEGATION_TOOL = "task"

const TOOL_COPY: Record<string, { running: string; done: string }> = {
  search_knowledge: {
    running: "Searching knowledge…",
    done: "Searched knowledge",
  },
  web_search: {
    running: "Searching the web…",
    done: "Searched the web",
  },
  create_list: {
    running: "Creating list…",
    done: "Created list",
  },
  create_knowledge: {
    running: "Creating doc…",
    done: "Created doc",
  },
  append_list_item: {
    running: "Adding to list…",
    done: "Added to list",
  },
  update_list_item: {
    running: "Updating list item…",
    done: "Updated list item",
  },
  [DELEGATION_TOOL]: {
    running: "Researching…",
    done: "Finished research",
  },
  [PLAN_TOOL_NAME]: {
    running: "Planning…",
    done: "Updated plan",
  },
}

const SCRATCHPAD_COPY = { running: "Working…", done: "Worked" }

export type AgentStepKind = "tool" | "scratchpad" | "plan" | "delegation"

export function toolStepKind(name: string): AgentStepKind {
  if (name === PLAN_TOOL_NAME) return "plan"
  if (name === DELEGATION_TOOL) return "delegation"
  if (SCRATCHPAD_TOOLS.has(name)) return "scratchpad"
  return "tool"
}

/** Friendly copy for known tools; falls back to a humanized name. */
export function toolStepLabel(name: string, done = false): string {
  const entry = TOOL_COPY[name]
  if (entry) return done ? entry.done : entry.running
  if (SCRATCHPAD_TOOLS.has(name)) {
    return done ? SCRATCHPAD_COPY.done : SCRATCHPAD_COPY.running
  }

  const pretty = name
    .split(/[_-]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ")

  return done ? pretty || "Tool" : `${pretty || "Tool"}…`
}

const MAX_DETAIL_LENGTH = 140

/** Which argument reads as a human summary of what the tool is doing. */
const DETAIL_ARG_BY_TOOL: Record<string, readonly string[]> = {
  [DELEGATION_TOOL]: ["description"],
  web_search: ["query"],
  search_knowledge: ["query"],
  create_list: ["name"],
  create_knowledge: ["title"],
}

/** Typed as an object on the wire, but tolerate a JSON string. */
function argumentsRecord(value: unknown): Record<string, unknown> | null {
  if (typeof value === "string") {
    const trimmed = value.trim()
    if (!trimmed.startsWith("{")) return null
    try {
      const parsed: unknown = JSON.parse(trimmed)
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
        return null
      }
      return parsed as Record<string, unknown>
    } catch {
      return null
    }
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

export function truncate(value: string, max: number): string {
  if (value.length <= max) return value
  return `${value.slice(0, max - 1).trimEnd()}…`
}

/**
 * A short, user-readable subject pulled from the call's arguments — "Acme
 * funding history" rather than `task(subagent_type=research)`. Scratchpad
 * calls deliberately return null: their arguments are implementation detail
 * (and potentially a whole file body).
 */
export function toolStepDetail(
  name: string,
  args: models.Json | undefined
): string | null {
  if (toolStepKind(name) === "scratchpad") return null
  const keys = DETAIL_ARG_BY_TOOL[name]
  if (!keys) return null

  const record = argumentsRecord(args)
  if (!record) return null

  for (const key of keys) {
    const value = record[key]
    if (typeof value === "string" && value.trim()) {
      return truncate(value.trim().replace(/\s+/g, " "), MAX_DETAIL_LENGTH)
    }
  }
  return null
}

export type AgentStepStatus = "running" | "done" | "error"

export type AgentStep = {
  id: string
  name: string
  label: string
  status: AgentStepStatus
  kind: AgentStepKind
  /** Human-readable subject from the arguments, when the tool has one. */
  detail?: string | null
  /** When the call was issued — drives the elapsed-time hint on long waits. */
  startedAt?: string
  arguments?: models.Json
  /** Created row object on success; error string on failure. */
  output?: models.Json | string
}

export type TranscriptItem =
  | { type: "user"; message: models.IMessage }
  | {
      type: "assistant"
      message: models.IMessage
      steps: AgentStep[]
      /** Current `write_todos` checklist for the turn; `[]` when unplanned. */
      plan: PlanItem[]
    }

function isAnswerAssistant(message: models.IMessage): boolean {
  const calls = toolCallParts(message)
  const text = messageText(message).trim()
  const inFlight = isInFlight(message.status)

  if (text) return true
  if (message.status === "error" || message.status === "cancelled") return true
  // Empty in-flight leaf without tool calls = typing / waiting for tokens.
  if (inFlight && calls.length === 0) return true
  return false
}

function isToolCallOnlyAssistant(message: models.IMessage): boolean {
  return (
    message.role === "assistant" &&
    toolCallParts(message).length > 0 &&
    !messageText(message).trim() &&
    !isInFlight(message.status) &&
    message.status !== "error" &&
    message.status !== "cancelled"
  )
}

function placeholderAssistant(seed: models.IMessage): models.IMessage {
  const now = new Date().toISOString()
  return {
    id: `pending-steps:${seed.id}`,
    conversation_id: seed.conversation_id,
    organization_id: seed.organization_id,
    parent_message_id: seed.id,
    role: "assistant",
    author_id: null,
    content: [],
    text_content: null,
    status: "streaming",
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

/**
 * Active-path transcript for the chat UI: user + assistant answer bubbles,
 * with tool_call / tool_result rounds attached as live "thinking" steps on
 * the following answer (or a placeholder while tools are still running).
 */
export function buildTranscript(
  messages: models.IMessage[],
  leafId: string | null
): TranscriptItem[] {
  const path = activePath(messages, leafId)
  const items: TranscriptItem[] = []
  let pendingSteps: AgentStep[] = []

  for (const message of path) {
    if (message.role === "user") {
      pendingSteps = []
      items.push({ type: "user", message })
      continue
    }

    if (message.role === "tool") {
      // Results normally resolve by matching tool_call_id, but some calls
      // land without one (backend omits it in a few tool-call shapes) — fall
      // back to the oldest still-running step, since results arrive in the
      // same order their calls were made within a round.
      const unresolved = pendingSteps.filter((step) => step.status === "running")
      for (const result of toolResultParts(message)) {
        const status: AgentStepStatus =
          message.status === "error" ? "error" : "done"
        let existing = pendingSteps.find(
          (step) => step.id === result.tool_call_id
        )
        if (!existing) existing = unresolved.shift()
        else {
          const idx = unresolved.indexOf(existing)
          if (idx !== -1) unresolved.splice(idx, 1)
        }

        if (existing) {
          existing.status = status
          existing.output = result.output
          existing.label = toolStepLabel(existing.name, true)
        } else {
          pendingSteps.push({
            id: result.tool_call_id,
            name: "tool",
            label: toolStepLabel("tool", true),
            status,
            kind: "tool",
            output: result.output,
          })
        }
      }
      continue
    }

    if (message.role !== "assistant") continue

    const calls = toolCallParts(message)
    calls.forEach((call, index) => {
      // Index-qualify the fallback id so two same-named calls without a
      // tool_call_id in one round don't collide and collapse into one step.
      const id = call.tool_call_id ?? `${message.id}:${call.name}:${index}`
      if (pendingSteps.some((step) => step.id === id)) return
      pendingSteps.push({
        id,
        name: call.name,
        label: toolStepLabel(call.name, false),
        status: "running",
        kind: toolStepKind(call.name),
        detail: toolStepDetail(call.name, call.arguments),
        startedAt: message.created_at,
        arguments: call.arguments,
      })
    })

    if (isToolCallOnlyAssistant(message)) {
      continue
    }

    if (isAnswerAssistant(message)) {
      items.push({
        type: "assistant",
        message,
        steps: pendingSteps,
        plan: planFromToolCalls(pendingSteps),
      })
      pendingSteps = []
    }
  }

  // Tools landed but the streaming answer leaf is not on this path yet
  // (brief SSE gap while the tree reparents). Still show the steps.
  if (pendingSteps.length > 0) {
    const seed = path[path.length - 1]
    if (seed) {
      items.push({
        type: "assistant",
        message: placeholderAssistant(seed),
        steps: pendingSteps,
        plan: planFromToolCalls(pendingSteps),
      })
    }
  }

  return items
}

/**
 * Steps to render in the timeline.
 *
 * `write_todos` calls are dropped — they render as the plan checklist instead
 * of as a step. Consecutive scratchpad calls collapse into one chip so an
 * agent that writes six notes doesn't produce six identical rows.
 */
export function visibleSteps(steps: readonly AgentStep[]): AgentStep[] {
  const visible: AgentStep[] = []

  for (const step of steps) {
    if (step.kind === "plan") continue

    const previous = visible[visible.length - 1]
    if (step.kind === "scratchpad" && previous?.kind === "scratchpad") {
      // Worst status wins: a run is still running until every call in it
      // resolves, and an error anywhere in the run surfaces on the chip.
      const status: AgentStepStatus =
        previous.status === "error" || step.status === "error"
          ? "error"
          : previous.status === "running" || step.status === "running"
            ? "running"
            : "done"
      visible[visible.length - 1] = {
        ...previous,
        status,
        label: toolStepLabel(previous.name, status !== "running"),
        // The merged chip is deliberately opaque — see SCRATCHPAD_TOOLS.
        arguments: undefined,
        output: undefined,
      }
      continue
    }

    visible.push(step)
  }

  return visible
}

/** Active-path messages suitable for the chat bubble UI. */
export function displayMessages(
  messages: models.IMessage[],
  leafId: string | null
): models.IMessage[] {
  return buildTranscript(messages, leafId).map((item) => item.message)
}
