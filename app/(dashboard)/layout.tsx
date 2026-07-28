import { redirect } from "next/navigation"

import { AppSidebar } from "@/components/shared/app-sidebar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { requireAccessToken } from "@/lib/api/auth"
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
  try {
    const { accessToken } = await requireAccessToken()
    profile = await getMyProfile(accessToken)
  } catch {
    profile = null
  }

  return (
    <SidebarProvider defaultOpen={false} className="min-h-svh bg-background">
      <AppSidebar
        user={{
          full_name: profile?.full_name ?? user.user_metadata?.full_name ?? null,
          email: profile?.email ?? user.email ?? null,
          avatar_url: profile?.avatar_url ?? user.user_metadata?.avatar_url ?? null,
        }}
      />
      <SidebarInset className="flex min-h-svh flex-1 flex-col bg-background md:peer-data-[variant=inset]:m-0 md:peer-data-[variant=inset]:rounded-none md:peer-data-[variant=inset]:shadow-none">
        {children}
      </SidebarInset>
    </SidebarProvider>
  )
}
