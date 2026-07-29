"use server"

import { revalidatePath } from "next/cache"

import { requireAccessToken } from "@/lib/api/auth"
import { ApiError } from "@/lib/api/client"
import {
  createConversation,
  getConversation,
} from "@/lib/api/conversations"
import {
  cancelMessage,
  createMessage,
  listMessages,
} from "@/lib/api/messages"
import { requirePrimaryOrgId } from "@/lib/api/org"
import { getPostHogClient } from "@/lib/posthog-server"

export type ChatActionResult = {
  error: string | null
  conversationId?: string
  conversation?: models.IConversation
  messages?: models.IMessage[]
  assistantMessage?: models.IMessage
}

function actionError(error: unknown): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error) return error.message
  return "Something went wrong"
}

/** Create a thread and post the first user turn. */
export async function startChatAction(
  content: string
): Promise<ChatActionResult> {
  const trimmed = content.trim()
  if (!trimmed) {
    return { error: "Message cannot be empty" }
  }

  try {
    const { userId, accessToken } = await requireAccessToken()
    const orgId = await requirePrimaryOrgId(accessToken)

    const conversation = await createConversation(accessToken, orgId)
    await createMessage(accessToken, conversation.id, { content: trimmed })

    const posthog = getPostHogClient()
    posthog.identify({ distinctId: userId })
    posthog.capture({
      distinctId: userId,
      event: "chat_started",
      properties: {
        conversation_id: conversation.id,
        organization_id: orgId,
      },
    })
    await posthog.shutdown()

    revalidatePath("/chat")
    revalidatePath("/chat", "layout")

    return {
      error: null,
      conversationId: conversation.id,
    }
  } catch (error) {
    return { error: actionError(error) }
  }
}

/** Post a user turn; returns the streaming assistant row + refreshed tree. */
export async function sendMessageAction(
  conversationId: string,
  content: string
): Promise<ChatActionResult> {
  const trimmed = content.trim()
  if (!trimmed) {
    return { error: "Message cannot be empty" }
  }

  try {
    const { userId, accessToken } = await requireAccessToken()
    const assistantMessage = await createMessage(
      accessToken,
      conversationId,
      { content: trimmed }
    )
    const [messages, conversation] = await Promise.all([
      listMessages(accessToken, conversationId),
      getConversation(accessToken, conversationId),
    ])

    const posthog = getPostHogClient()
    posthog.identify({ distinctId: userId })
    posthog.capture({
      distinctId: userId,
      event: "chat_message_sent",
      properties: {
        conversation_id: conversationId,
        message_id: assistantMessage.id,
      },
    })
    await posthog.shutdown()

    revalidatePath(`/chat/${conversationId}`)
    revalidatePath("/chat")
    revalidatePath("/chat", "layout")

    return {
      error: null,
      assistantMessage,
      messages,
      conversation,
    }
  } catch (error) {
    return { error: actionError(error) }
  }
}

export async function cancelMessageAction(
  messageId: string,
  conversationId: string
): Promise<ChatActionResult> {
  try {
    const { accessToken } = await requireAccessToken()
    const assistantMessage = await cancelMessage(accessToken, messageId)
    const [messages, conversation] = await Promise.all([
      listMessages(accessToken, conversationId),
      getConversation(accessToken, conversationId),
    ])

    revalidatePath(`/chat/${conversationId}`)

    return {
      error: null,
      assistantMessage,
      messages,
      conversation,
    }
  } catch (error) {
    return { error: actionError(error) }
  }
}
