/**
 * `write_todos` plan checklist.
 *
 * The deep-agent stack publishes its plan by calling a `write_todos` tool with
 * the full list on every update — there is no dedicated SSE event, the call
 * arrives inside an ordinary `assistant_tool_calls` frame. The most recent call
 * in a turn is the current plan; earlier ones are superseded.
 */

export const PLAN_TOOL_NAME = "write_todos"

export type PlanItemStatus = "pending" | "in_progress" | "completed"

export type PlanItem = {
  content: string
  status: PlanItemStatus
}

/** Minimal shape a plan can be read from — avoids importing AgentStep here. */
export type PlanToolCall = {
  name: string
  /** Typed as an object on the wire, but tolerate a JSON string. */
  arguments?: models.Json | string
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function normalizeStatus(value: unknown): PlanItemStatus {
  if (typeof value !== "string") return "pending"
  const normalized = value.trim().toLowerCase().replace(/-/g, "_")
  if (normalized === "in_progress" || normalized === "active") {
    return "in_progress"
  }
  if (
    normalized === "completed" ||
    normalized === "complete" ||
    normalized === "done"
  ) {
    return "completed"
  }
  return "pending"
}

/** Tool arguments may arrive as an object or as a JSON string. */
function parseArguments(value: unknown): Record<string, unknown> | null {
  if (typeof value === "string") {
    const trimmed = value.trim()
    if (!trimmed.startsWith("{")) return null
    try {
      return asRecord(JSON.parse(trimmed))
    } catch {
      return null
    }
  }
  return asRecord(value)
}

function planFromArguments(value: unknown): PlanItem[] | null {
  const args = parseArguments(value)
  if (!args) return null

  const raw = args.todos ?? args.plan ?? args.items
  if (!Array.isArray(raw)) return null

  const items: PlanItem[] = []
  for (const entry of raw) {
    if (typeof entry === "string") {
      const content = entry.trim()
      if (content) items.push({ content, status: "pending" })
      continue
    }
    const record = asRecord(entry)
    if (!record) continue
    const content =
      typeof record.content === "string"
        ? record.content
        : typeof record.task === "string"
          ? record.task
          : typeof record.title === "string"
            ? record.title
            : null
    if (!content?.trim()) continue
    items.push({
      content: content.trim(),
      status: normalizeStatus(record.status),
    })
  }

  return items.length > 0 ? items : null
}

/**
 * Current plan for a turn: the last `write_todos` call that carried a usable
 * list. Returns `[]` when the turn never published one (short turns skip it).
 */
export function planFromToolCalls(calls: readonly PlanToolCall[]): PlanItem[] {
  let plan: PlanItem[] = []
  for (const call of calls) {
    if (call.name !== PLAN_TOOL_NAME) continue
    const next = planFromArguments(call.arguments)
    if (next) plan = next
  }
  return plan
}

/** True once every item is done — the plan collapses to a summary line. */
export function isPlanComplete(plan: readonly PlanItem[]): boolean {
  return plan.length > 0 && plan.every((item) => item.status === "completed")
}
