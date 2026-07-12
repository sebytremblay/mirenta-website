"use server"

import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { encodedRedirect } from "@/lib/utils"
import { getPostHogClient } from "@/lib/posthog-server"
import { requireAccessToken } from "@/lib/api/auth"
import { ApiError } from "@/lib/api/client"
import {
  createOrganization,
  listOrganizations,
  updateOrganization,
} from "@/lib/api/organizations"
import { getPrimaryOrgId } from "@/lib/api/org"
import { updateMyProfile } from "@/lib/api/profiles"

export async function signUpAction(formData: FormData) {
  const email = formData.get("email")?.toString()
  const password = formData.get("password")?.toString()

  if (!email || !password) {
    return encodedRedirect("error", "/sign-up", "Email and password are required")
  }

  const supabase = await createClient()
  const { data, error } = await supabase.auth.signUp({ email, password })

  if (error) {
    return encodedRedirect("error", "/sign-up", error.message)
  }

  const posthog = getPostHogClient()
  const userId = data.user?.id ?? email
  posthog.identify({ distinctId: userId, properties: { email } })
  posthog.capture({ distinctId: userId, event: "user_signed_up", properties: { email } })
  await posthog.shutdown()

  return encodedRedirect(
    "success",
    "/sign-up",
    "Thanks for signing up! Please check your email to confirm your account."
  )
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

  redirect("/contacts")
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

export async function saveNameAction(formData: FormData) {
  const full_name = formData.get("full_name")?.toString()
  if (!full_name) return encodedRedirect("error", "/onboarding/name", "Please enter your name.")

  const { userId, accessToken } = await requireAccessToken()

  try {
    await updateMyProfile(accessToken, { full_name })
  } catch (error) {
    const message = error instanceof ApiError ? error.message : "Failed to save name."
    return encodedRedirect("error", "/onboarding/name", message)
  }

  const posthog = getPostHogClient()
  posthog.capture({ distinctId: userId, event: "onboarding_name_completed", properties: { user_id: userId } })
  await posthog.shutdown()

  redirect("/onboarding/company")
}

export async function saveCompanyAction(formData: FormData) {
  const name = formData.get("company_name")?.toString()
  if (!name) return encodedRedirect("error", "/onboarding/company", "Please enter your company name.")

  const { userId, accessToken } = await requireAccessToken()

  try {
    const existing = await listOrganizations(accessToken)
    if (existing.length > 0) {
      await updateOrganization(accessToken, existing[0].id, { name })
    } else {
      const slug =
        name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") +
        "-" +
        Math.random().toString(36).slice(2, 6)
      await createOrganization(accessToken, { name, slug })
    }
  } catch (error) {
    const message = error instanceof ApiError ? error.message : "Failed to save company."
    return encodedRedirect("error", "/onboarding/company", message)
  }

  const posthog = getPostHogClient()
  posthog.capture({ distinctId: userId, event: "onboarding_company_completed", properties: { user_id: userId } })
  await posthog.shutdown()

  redirect("/onboarding/website")
}

export async function saveWebsiteAction(formData: FormData) {
  const website_url = formData.get("website_url")?.toString()
  if (!website_url) return encodedRedirect("error", "/onboarding/website", "Please enter your website.")

  const { userId, accessToken } = await requireAccessToken()

  try {
    const orgId = await getPrimaryOrgId(accessToken)
    if (!orgId) {
      return encodedRedirect("error", "/onboarding/website", "No organization found.")
    }
    await updateOrganization(accessToken, orgId, { website_url })
  } catch (error) {
    const message = error instanceof ApiError ? error.message : "Failed to save website."
    return encodedRedirect("error", "/onboarding/website", message)
  }

  const posthog = getPostHogClient()
  posthog.capture({
    distinctId: userId,
    event: "onboarding_website_completed",
    properties: { user_id: userId, website_url },
  })
  await posthog.shutdown()

  redirect("/onboarding/ready")
}

export async function completeOnboardingAction() {
  const { userId, accessToken } = await requireAccessToken()
  const supabase = await createClient()

  try {
    await updateMyProfile(accessToken, { onboarding_completed: true })
  } catch (error) {
    const message = error instanceof ApiError ? error.message : "Failed to complete onboarding."
    return encodedRedirect("error", "/onboarding/ready", message)
  }

  await supabase.auth.updateUser({ data: { onboarding_completed: true } })

  const posthog = getPostHogClient()
  posthog.capture({ distinctId: userId, event: "onboarding_completed", properties: { user_id: userId } })
  await posthog.shutdown()

  redirect("/contacts")
}

export async function signOutAction() {
  const supabase = await createClient()
  await supabase.auth.signOut()
  redirect("/sign-in")
}
