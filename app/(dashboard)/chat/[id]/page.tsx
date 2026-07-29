import { notFound, redirect } from "next/navigation"

import { ChatConversation } from "@/components/chat/chat-conversation"
import { requireAccessToken } from "@/lib/api/auth"
import { ApiError } from "@/lib/api/client"
import { getConversation } from "@/lib/api/conversations"
import { listMessages } from "@/lib/api/messages"
import { getPrimaryOrgId } from "@/lib/api/org"

export default async function ChatConversationPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { accessToken } = await requireAccessToken()
  const orgId = await getPrimaryOrgId(accessToken)

  if (!orgId) {
    redirect("/chat")
  }

  let conversation: models.IConversation
  let messages: models.IMessage[]

  try {
    ;[conversation, messages] = await Promise.all([
      getConversation(accessToken, id),
      listMessages(accessToken, id),
    ])
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      notFound()
    }
    throw error
  }

  if (conversation.organization_id !== orgId || conversation.deleted_at) {
    notFound()
  }

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col overflow-hidden">
      <ChatConversation
        key={conversation.id}
        conversation={conversation}
        initialMessages={messages}
      />
    </div>
  )
}
