import type { AgentStep, TranscriptItem } from "@/lib/chat/active-path"

/** A completed agent tool that mutated a library resource. */
export type LibraryMutation = {
  stepId: string
  type: "list" | "knowledge"
  id: string
  /** For update_list_item when list_id is not yet known from output. */
  itemId?: string
}

const APPEND_LIST_ITEM = "append_list_item"
const UPDATE_LIST_ITEM = "update_list_item"

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function stringField(
  record: Record<string, unknown> | null,
  key: string
): string | null {
  if (!record) return null
  const value = record[key]
  return typeof value === "string" && value.trim() ? value : null
}

/** Success tool payloads may be objects or JSON strings; plain strings are errors. */
function parseToolPayload(value: unknown): Record<string, unknown> | null {
  if (typeof value === "string") {
    const trimmed = value.trim()
    if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) return null
    try {
      return asRecord(JSON.parse(trimmed))
    } catch {
      return null
    }
  }
  return asRecord(value)
}

function mutationFromStep(step: AgentStep): LibraryMutation | null {
  if (step.status !== "done") return null

  const args = asRecord(step.arguments)
  const output = parseToolPayload(step.output)

  if (step.name === APPEND_LIST_ITEM) {
    const listId =
      stringField(args, "list_id") ?? stringField(output, "list_id")
    if (!listId) return null
    return { stepId: step.id, type: "list", id: listId }
  }

  if (step.name === UPDATE_LIST_ITEM) {
    const listId = stringField(output, "list_id")
    const itemId = stringField(args, "item_id") ?? stringField(output, "id")
    if (listId) {
      return { stepId: step.id, type: "list", id: listId, itemId: itemId ?? undefined }
    }
    // list_id may be missing from a partial payload — callers can match itemId
    // against the open panel's rows.
    if (itemId) {
      return { stepId: step.id, type: "list", id: "", itemId }
    }
    return null
  }

  return null
}

/** Completed append/update list-item steps across a transcript. */
export function libraryMutationsFromTranscript(
  transcript: TranscriptItem[]
): LibraryMutation[] {
  const mutations: LibraryMutation[] = []
  for (const item of transcript) {
    if (item.type !== "assistant") continue
    for (const step of item.steps) {
      const mutation = mutationFromStep(step)
      if (mutation) mutations.push(mutation)
    }
  }
  return mutations
}

/** Whether a mutation should refresh the currently open library panel. */
export function mutationTouchesOpenResource(
  mutation: LibraryMutation,
  open: { type: "list" | "knowledge"; id: string },
  openItemIds?: ReadonlySet<string>
): boolean {
  if (mutation.type !== open.type) return false
  if (mutation.id && mutation.id === open.id) return true
  if (
    mutation.type === "list" &&
    mutation.itemId &&
    openItemIds?.has(mutation.itemId)
  ) {
    return true
  }
  return false
}
