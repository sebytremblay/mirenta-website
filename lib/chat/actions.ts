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

/** Create an empty thread; the client starts the first turn via layout-owned SSE. */
export async function startChatAction(): Promise<ChatActionResult> {
  try {
    const { userId, accessToken } = await requireAccessToken()
    const orgId = await requirePrimaryOrgId(accessToken)

    const conversation = await createConversation(accessToken, orgId)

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
      conversation,
    }
  } catch (error) {
    return { error: actionError(error) }
  }
}

/** Analytics after the SSE stream yields the assistant row. */
export async function trackMessageSentAction(
  conversationId: string,
  messageId: string
): Promise<void> {
  try {
    const { userId } = await requireAccessToken()
    const posthog = getPostHogClient()
    posthog.identify({ distinctId: userId })
    posthog.capture({
      distinctId: userId,
      event: "chat_message_sent",
      properties: {
        conversation_id: conversationId,
        message_id: messageId,
      },
    })
    await posthog.shutdown()
  } catch {
    // Analytics must not block the chat UI.
  }
}

/** Refresh sidebar / RSC payloads after a streamed turn finishes. */
export async function revalidateChatAction(
  conversationId: string
): Promise<void> {
  revalidatePath(`/chat/${conversationId}`)
  revalidatePath("/chat")
  revalidatePath("/chat", "layout")
}

/**
 * Re-read a conversation + its messages from the API.
 *
 * A turn can outlive the tab that started it (deep-agent research turns run
 * for tens of seconds and people navigate away), and the SSE generator lives
 * in whichever API worker took the POST — there is no stream to re-attach to.
 * The client polls this after a reload while the leaf is still `streaming`.
 * Read-only: no revalidation, no analytics.
 */
export async function refreshConversationAction(
  conversationId: string
): Promise<ChatActionResult> {
  try {
    const { accessToken } = await requireAccessToken()
    const [messages, conversation] = await Promise.all([
      listMessages(accessToken, conversationId),
      getConversation(accessToken, conversationId),
    ])
    return { error: null, conversation, messages }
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
