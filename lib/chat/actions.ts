"use server"

import { revalidatePath } from "next/cache"

import { ApiError } from "@/lib/api/client"
import { requireAccessToken } from "@/lib/api/auth"
import {
  createConversation,
  getConversation,
} from "@/lib/api/conversations"
import { cancelMessage, createMessage, listMessages } from "@/lib/api/messages"
import { getPrimaryOrgId } from "@/lib/api/org"
import { getPostHogClient } from "@/lib/posthog-server"

export async function startChatAction(
  content: string
): Promise<{ conversationId: string | null; error: string | null }> {
  const trimmed = content.trim()
  if (!trimmed) return { conversationId: null, error: "Message is required." }

  try {
    const { accessToken, userId } = await requireAccessToken()
    const orgId = await getPrimaryOrgId(accessToken)
    if (!orgId) return { conversationId: null, error: "No organization found." }

    const conversation = await createConversation(accessToken, orgId, {
      title: "New chat",
    })

    await createMessage(accessToken, conversation.id, {
      content: trimmed,
    })

    const posthog = getPostHogClient()
    posthog.identify({ distinctId: userId })
    posthog.capture({
      distinctId: userId,
      event: "chat_started",
      properties: {
        user_id: userId,
        conversation_id: conversation.id,
        organization_id: orgId,
      },
    })
    await posthog.shutdown()

    revalidatePath("/chat")
    return { conversationId: conversation.id, error: null }
  } catch (error) {
    const message =
      error instanceof ApiError ? error.message : "Failed to start chat."
    return { conversationId: null, error: message }
  }
}

export async function sendMessageAction(
  conversationId: string,
  content: string
): Promise<{
  assistantMessage: models.IMessage | null
  error: string | null
}> {
  const trimmed = content.trim()
  if (!trimmed) {
    return { assistantMessage: null, error: "Message is required." }
  }

  try {
    const { accessToken, userId } = await requireAccessToken()

    const assistantMessage = await createMessage(
      accessToken,
      conversationId,
      { content: trimmed }
    )

    const posthog = getPostHogClient()
    posthog.identify({ distinctId: userId })
    posthog.capture({
      distinctId: userId,
      event: "chat_message_sent",
      properties: {
        user_id: userId,
        conversation_id: conversationId,
        assistant_message_id: assistantMessage.id,
      },
    })
    await posthog.shutdown()

    revalidatePath(`/chat/${conversationId}`)
    return { assistantMessage, error: null }
  } catch (error) {
    const message =
      error instanceof ApiError ? error.message : "Failed to send message."
    return { assistantMessage: null, error: message }
  }
}

export async function cancelMessageAction(
  messageId: string,
  conversationId: string
): Promise<{ message: models.IMessage | null; error: string | null }> {
  try {
    const { accessToken } = await requireAccessToken()
    const message = await cancelMessage(accessToken, messageId)
    revalidatePath(`/chat/${conversationId}`)
    return { message, error: null }
  } catch (error) {
    const message =
      error instanceof ApiError ? error.message : "Failed to cancel message."
    return { message: null, error: message }
  }
}

export async function refreshConversationAction(conversationId: string): Promise<{
  conversation: models.IConversation | null
  messages: models.IMessage[]
  error: string | null
}> {
  try {
    const { accessToken } = await requireAccessToken()
    const [conversation, messages] = await Promise.all([
      getConversation(accessToken, conversationId),
      listMessages(accessToken, conversationId),
    ])
    return { conversation, messages, error: null }
  } catch (error) {
    const message =
      error instanceof ApiError
        ? error.message
        : "Failed to refresh conversation."
    return { conversation: null, messages: [], error: message }
  }
}
