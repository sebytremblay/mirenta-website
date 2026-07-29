import { redirect } from "next/navigation"

import { AppSidebar } from "@/components/shared/app-sidebar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { requireAccessToken } from "@/lib/api/auth"
import { listConversations } from "@/lib/api/conversations"
import { getPrimaryOrgId } from "@/lib/api/org"
import { getMyProfile } from "@/lib/api/profiles"
import { createClient } from "@/lib/supabase/server"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect("/sign-in")
  }

  let profile: models.IProfile | null = null
  let chats: { id: string; title: string; href: string }[] = []

  try {
    const { accessToken } = await requireAccessToken()
    profile = await getMyProfile(accessToken)
    const orgId = await getPrimaryOrgId(accessToken)

    if (orgId) {
      const conversations = await listConversations(accessToken, orgId).catch(
        () => []
      )

      chats = conversations.map((conversation) => ({
        id: conversation.id,
        title: conversation.title || "New chat",
        href: `/chat/${conversation.id}`,
      }))
    }
  } catch {
    profile = null
  }

  return (
    <SidebarProvider
      defaultOpen={false}
      className="h-svh overflow-hidden bg-background"
    >
      <AppSidebar
        user={{
          full_name:
            profile?.full_name ?? user.user_metadata?.full_name ?? null,
          email: profile?.email ?? user.email ?? null,
          avatar_url:
            profile?.avatar_url ?? user.user_metadata?.avatar_url ?? null,
        }}
        chats={chats}
      />
      <SidebarInset className="flex h-full min-h-0 flex-1 flex-col overflow-hidden bg-background md:peer-data-[variant=inset]:m-0 md:peer-data-[variant=inset]:rounded-none md:peer-data-[variant=inset]:shadow-none">
        {children}
      </SidebarInset>
    </SidebarProvider>
  )
}
