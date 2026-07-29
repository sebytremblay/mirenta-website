import { apiFetch } from "@/lib/api/client"

export async function listMessages(
  accessToken: string,
  conversationId: string
): Promise<models.IMessage[]> {
  return apiFetch<models.IMessage[]>(
    `/conversations/${conversationId}/messages`,
    { accessToken }
  )
}

/**
 * Cancel an in-flight assistant message.
 * Creating messages streams over SSE via `app/api/conversations/[id]/messages`.
 */
export async function cancelMessage(
  accessToken: string,
  messageId: string
): Promise<models.IMessage> {
  return apiFetch<models.IMessage>(`/messages/${messageId}/cancel`, {
    accessToken,
    method: "POST",
  })
}
