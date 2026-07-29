import { apiFetch } from "@/lib/api/client"

export async function listConversations(
  accessToken: string,
  orgId: string
): Promise<models.IConversation[]> {
  return apiFetch<models.IConversation[]>(
    `/organizations/${orgId}/conversations`,
    { accessToken }
  )
}

export async function createConversation(
  accessToken: string,
  orgId: string,
  body: {
    title?: string
    model?: string
    system_prompt?: string | null
    temperature?: number
    max_output_tokens?: number | null
    visibility?: models.Visibility
    metadata?: models.Json
  } = {}
): Promise<models.IConversation> {
  return apiFetch<models.IConversation>(
    `/organizations/${orgId}/conversations`,
    {
      accessToken,
      method: "POST",
      body,
    }
  )
}

export async function getConversation(
  accessToken: string,
  conversationId: string
): Promise<models.IConversation> {
  return apiFetch<models.IConversation>(`/conversations/${conversationId}`, {
    accessToken,
  })
}

export async function updateConversation(
  accessToken: string,
  conversationId: string,
  body: {
    title?: string
    model?: string
    system_prompt?: string | null
    temperature?: number
    max_output_tokens?: number | null
    visibility?: models.Visibility
    is_pinned?: boolean
    is_archived?: boolean
    metadata?: models.Json
  }
): Promise<models.IConversation> {
  return apiFetch<models.IConversation>(`/conversations/${conversationId}`, {
    accessToken,
    method: "PATCH",
    body,
  })
}

export async function deleteConversation(
  accessToken: string,
  conversationId: string
): Promise<void> {
  await apiFetch<void>(`/conversations/${conversationId}`, {
    accessToken,
    method: "DELETE",
  })
}
