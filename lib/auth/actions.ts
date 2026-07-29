"use server"

import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { encodedRedirect } from "@/lib/utils"
import { getPostHogClient } from "@/lib/posthog-server"
import { createOrganization } from "@/lib/api/organizations"

/** "acme.com" -> "Acme"; falls back when the email has no usable domain part. */
function deriveOrgName(email: string): string {
  const domain = email.split("@")[1]?.split(".")[0]
  if (!domain) return "My Organization"
  return domain.charAt(0).toUpperCase() + domain.slice(1)
}

function slugify(name: string): string {
  return (
    name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") +
    "-" +
    Math.random().toString(36).slice(2, 6)
  )
}

export async function signUpAction(formData: FormData) {
  const email = formData.get("email")?.toString()
  const password = formData.get("password")?.toString()
  const website = formData.get("website")?.toString().trim() || null
  const signUpPath = website ? `/sign-up?website=${encodeURIComponent(website)}` : "/sign-up"

  if (!email || !password) {
    return encodedRedirect("error", signUpPath, "Email and password are required")
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({ email, password })

  if (error) {
    return encodedRedirect("error", signUpPath, error.message)
  }

  const posthog = getPostHogClient()
  const userId = data.user?.id ?? email
  posthog.identify({ distinctId: userId, properties: { email } })
  posthog.capture({ distinctId: userId, event: "user_signed_up", properties: { email } })
  await posthog.shutdown()

  if (!data.session) {
    return encodedRedirect(
      "success",
      "/sign-up",
      "Thanks for signing up! Please check your email to confirm your account."
    )
  }

  const name = deriveOrgName(email)
  try {
    await createOrganization(data.session.access_token, {
      name,
      slug: slugify(name),
      website_url: website,
    })
  } catch {
    // Best-effort — a failed org create shouldn't block the user from reaching chat.
  }

  redirect("/chat")
}

export async function signInAction(formData: FormData) {
  const email = formData.get("email")?.toString()
  const password = formData.get("password")?.toString()

  if (!email || !password) {
    return encodedRedirect("error", "/sign-in", "Email and password are required")
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })

  if (error) {
    return encodedRedirect("error", "/sign-in", error.message)
  }

  const posthog = getPostHogClient()
  const userId = data.user?.id ?? email
  posthog.identify({ distinctId: userId, properties: { email } })
  posthog.capture({ distinctId: userId, event: "user_signed_in", properties: { email } })
  await posthog.shutdown()

  redirect("/chat")
}

export async function forgotPasswordAction(formData: FormData) {
  const email = formData.get("email")?.toString()

  if (!email) {
    return encodedRedirect("error", "/forgot-password", "Email is required")
  }

  const supabase = await createClient()
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL}/auth/callback?next=/reset-password`,
  })

  if (error) {
    return encodedRedirect("error", "/forgot-password", error.message)
  }

  const posthog = getPostHogClient()
  posthog.capture({ distinctId: email, event: "password_reset_requested", properties: { email } })
  await posthog.shutdown()

  return encodedRedirect(
    "success",
    "/forgot-password",
    "Check your email for a password reset link."
  )
}

export async function signOutAction() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect("/sign-in")
}
