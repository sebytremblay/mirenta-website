import { redirect } from "next/navigation"

import { AppSidebar } from "@/components/shared/app-sidebar"
import type { LibraryPanelItem } from "@/components/shared/sidebar-library-panel"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { requireAccessToken } from "@/lib/api/auth"
import { listKnowledgeArticles } from "@/lib/api/knowledge"
import { listLists } from "@/lib/api/lists"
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
  let lists: LibraryPanelItem[] = []
  let knowledge: LibraryPanelItem[] = []

  try {
    const { accessToken } = await requireAccessToken()
    profile = await getMyProfile(accessToken)

    const orgId = await getPrimaryOrgId(accessToken)
    if (orgId) {
      const [listRows, knowledgeRows] = await Promise.all([
        listLists(accessToken, orgId).catch(() => [] as models.IList[]),
        listKnowledgeArticles(accessToken, orgId).catch(
          () => [] as models.IKnowledgeArticle[]
        ),
      ])

      lists = listRows.map((list) => ({
        id: list.id,
        title: list.name,
        subtitle: list.description,
        href: `/lists/${list.id}`,
      }))

      knowledge = knowledgeRows.map((article) => ({
        id: article.id,
        title: article.title,
        subtitle: article.summary,
        href: `/knowledge/${article.id}`,
      }))
    }
  } catch {
    profile = null
  }

  return (
    <SidebarProvider defaultOpen={false} className="min-h-svh bg-background">
      <AppSidebar
        user={{
          full_name: profile?.full_name ?? user.user_metadata?.full_name ?? null,
          email: profile?.email ?? user.email ?? null,
          avatar_url:
            profile?.avatar_url ?? user.user_metadata?.avatar_url ?? null,
        }}
        lists={lists}
        knowledge={knowledge}
      />
      <SidebarInset className="flex min-h-svh flex-1 flex-col bg-background md:peer-data-[variant=inset]:m-0 md:peer-data-[variant=inset]:rounded-none md:peer-data-[variant=inset]:shadow-none">
        {children}
      </SidebarInset>
    </SidebarProvider>
  )
}
