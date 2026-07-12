import { apiFetch } from "@/lib/api/client"

export async function listKnowledge(
  accessToken: string,
  orgId: string
): Promise<models.IKnowledge[]> {
  return apiFetch<models.IKnowledge[]>(`/organizations/${orgId}/knowledge`, {
    accessToken,
  })
}

export async function getKnowledge(
  accessToken: string,
  orgId: string,
  knowledgeId: string
): Promise<models.IKnowledge> {
  const entries = await listKnowledge(accessToken, orgId)
  const entry = entries.find((e) => e.id === knowledgeId)
  if (!entry) {
    throw new Error("Knowledge entry not found")
  }
  return entry
}

export async function createKnowledge(
  accessToken: string,
  orgId: string,
  body: {
    title: string
    content: string
    kind?: models.KnowledgeKind
    metadata?: Record<string, unknown>
    is_active?: boolean
  }
): Promise<models.IKnowledge> {
  return apiFetch<models.IKnowledge>(`/organizations/${orgId}/knowledge`, {
    accessToken,
    method: "POST",
    body,
  })
}

export async function updateKnowledge(
  accessToken: string,
  orgId: string,
  knowledgeId: string,
  body: {
    title?: string
    content?: string
    kind?: models.KnowledgeKind
    metadata?: Record<string, unknown>
    is_active?: boolean
  }
): Promise<models.IKnowledge> {
  return apiFetch<models.IKnowledge>(
    `/organizations/${orgId}/knowledge/${knowledgeId}`,
    {
      accessToken,
      method: "PATCH",
      body,
    }
  )
}
