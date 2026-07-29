import { apiFetch } from "@/lib/api/client"

export async function listConversations(
  accessToken: string,
  orgId: string,
  options?: { includeArchived?: boolean }
): Promise<models.IConversation[]> {
  const query = options?.includeArchived ? "?include_archived=true" : ""
  return apiFetch<models.IConversation[]>(
    `/organizations/${orgId}/conversations${query}`,
    { accessToken }
  )
}

export async function getConversation(
  accessToken: string,
  conversationId: string
): Promise<models.IConversation> {
  return apiFetch<models.IConversation>(
    `/conversations/${conversationId}`,
    { accessToken }
  )
}

export async function createConversation(
  accessToken: string,
  orgId: string,
  body?: {
    title?: string
    model?: string | null
    system_prompt?: string | null
    temperature?: number | null
    max_output_tokens?: number | null
    visibility?: models.Visibility
    metadata?: models.Json
  }
): Promise<models.IConversation> {
  return apiFetch<models.IConversation>(
    `/organizations/${orgId}/conversations`,
    {
      accessToken,
      method: "POST",
      body: body ?? {},
    }
  )
}

export async function updateConversation(
  accessToken: string,
  conversationId: string,
  body: {
    title?: string
    title_is_auto?: boolean
    model?: string | null
    system_prompt?: string | null
    temperature?: number | null
    max_output_tokens?: number | null
    visibility?: models.Visibility
    is_pinned?: boolean
    is_archived?: boolean
    metadata?: models.Json
    current_leaf_message_id?: string | null
  }
): Promise<models.IConversation> {
  return apiFetch<models.IConversation>(
    `/conversations/${conversationId}`,
    {
      accessToken,
      method: "PATCH",
      body,
    }
  )
}

export async function deleteConversation(
  accessToken: string,
  conversationId: string
): Promise<models.IConversation> {
  return apiFetch<models.IConversation>(
    `/conversations/${conversationId}`,
    {
      accessToken,
      method: "DELETE",
    }
  )
}
