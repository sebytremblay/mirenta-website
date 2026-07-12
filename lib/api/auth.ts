import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"

/** Validate the user and return their Supabase access token for API calls. */
export async function requireAccessToken(): Promise<{
  userId: string
  accessToken: string
}> {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/sign-in")

  const {
    data: { session },
  } = await supabase.auth.getSession()
  const accessToken = session?.access_token
  if (!accessToken) redirect("/sign-in")

  return { userId: user.id, accessToken }
}
