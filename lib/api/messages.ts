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

export async function createMessage(
  accessToken: string,
  conversationId: string,
  body: {
    content: string | models.MessagePart[]
    parent_message_id?: string | null
  }
): Promise<models.IMessage> {
  return apiFetch<models.IMessage>(
    `/conversations/${conversationId}/messages`,
    {
      accessToken,
      method: "POST",
      body,
    }
  )
}

export async function cancelMessage(
  accessToken: string,
  messageId: string
): Promise<models.IMessage> {
  return apiFetch<models.IMessage>(`/messages/${messageId}/cancel`, {
    accessToken,
    method: "POST",
  })
}
