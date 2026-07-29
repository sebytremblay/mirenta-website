import { redirect } from "next/navigation"

import { ChatWelcome } from "@/components/chat/chat-welcome"
import { requireAccessToken } from "@/lib/api/auth"
import { getPrimaryOrgId } from "@/lib/api/org"

export default async function ChatPage() {
  const { accessToken } = await requireAccessToken()
  const orgId = await getPrimaryOrgId(accessToken)
  if (!orgId) redirect("/onboarding/name")

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ChatWelcome />
    </div>
  )
}
