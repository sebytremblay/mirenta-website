import type { AgentStep, TranscriptItem } from "@/lib/chat/active-path"

export type CreatedLibraryResource = {
  id: string
  type: "list" | "knowledge"
  title: string
  description: string | null
  toolCallId: string
}

const CREATE_LIST = "create_list"
const CREATE_KNOWLEDGE = "create_knowledge"

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null
  return value as Record<string, unknown>
}

function resourceFromCreateStep(
  step: AgentStep
): CreatedLibraryResource | null {
  if (step.status !== "done") return null
  if (step.name !== CREATE_LIST && step.name !== CREATE_KNOWLEDGE) return null
  // String output is a tool error — skip the card.
  if (typeof step.output === "string") return null

  const output = asRecord(step.output)
  if (!output || typeof output.id !== "string" || !output.id) return null

  if (step.name === CREATE_LIST) {
    const title =
      typeof output.name === "string" && output.name.trim()
        ? output.name
        : "Untitled list"
    const description =
      typeof output.kind === "string" && output.kind.trim()
        ? output.kind
        : typeof output.description === "string"
          ? output.description
          : null
    return {
      id: output.id,
      type: "list",
      title,
      description,
      toolCallId: step.id,
    }
  }

  const title =
    typeof output.title === "string" && output.title.trim()
      ? output.title
      : "Untitled doc"
  const description =
    typeof output.summary === "string" ? output.summary : null
  return {
    id: output.id,
    type: "knowledge",
    title,
    description,
    toolCallId: step.id,
  }
}

/** Created lists/docs inferred from completed create_* agent steps. */
export function createdResourcesFromSteps(
  steps: AgentStep[]
): CreatedLibraryResource[] {
  const resources: CreatedLibraryResource[] = []
  for (const step of steps) {
    const resource = resourceFromCreateStep(step)
    if (resource) resources.push(resource)
  }
  return resources
}

/** All created library resources across a transcript. */
export function createdLibraryResourcesFromTranscript(
  transcript: TranscriptItem[]
): CreatedLibraryResource[] {
  return transcript.flatMap((item) =>
    item.type === "assistant" ? createdResourcesFromSteps(item.steps) : []
  )
}
