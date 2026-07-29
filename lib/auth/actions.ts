"use server"

import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { encodedRedirect } from "@/lib/utils"
import { getPostHogClient } from "@/lib/posthog-server"
import { createOrganization } from "@/lib/api/organizations"

function titleCaseWord(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()
}

/** Ensure a usable absolute URL for `organizations.website_url`. */
function normalizeWebsiteUrl(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return trimmed
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}

/**
 * First meaningful word from a website string for org naming.
 * `www.acme.com` / `https://acme.io` → "Acme"
 */
function firstWordFromWebsite(website: string): string | null {
  const trimmed = website.trim()
  if (!trimmed) return null

  try {
    const host = new URL(normalizeWebsiteUrl(trimmed)).hostname
      .replace(/^www\./i, "")
      .toLowerCase()
    const label = host.split(".").filter(Boolean)[0]
    const word = label?.split(/[^a-z0-9]+/i).filter(Boolean)[0]
    return word ? titleCaseWord(word) : null
  } catch {
    const word = trimmed
      .replace(/^https?:\/\//i, "")
      .replace(/^www\./i, "")
      .split(/[^a-z0-9]+/i)
      .filter(Boolean)[0]
    return word ? titleCaseWord(word) : null
  }
}

const CONSUMER_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
  "msn.com",
  "yahoo.com",
  "ymail.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "aol.com",
  "proton.me",
  "protonmail.com",
])

/**
 * Org name from signup email when no landing-page website was provided.
 * Consumer inboxes (gmail/outlook/…) use the local part; company domains use
 * the domain label (`jane@acme.com` → "Acme").
 */
function deriveOrgNameFromEmail(email: string): string {
  const [local, domain] = email.toLowerCase().split("@")
  if (!domain) return "My Organization"

  if (CONSUMER_EMAIL_DOMAINS.has(domain)) {
    const word = local?.split(/[^a-z0-9]+/i).filter(Boolean)[0]
    return word ? titleCaseWord(word) : "My Organization"
  }

  const label = domain.split(".")[0]
  return label ? titleCaseWord(label) : "My Organization"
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
  const websiteRaw = formData.get("website")?.toString().trim() || null
  const websiteUrl = websiteRaw ? normalizeWebsiteUrl(websiteRaw) : null
  const signUpPath = websiteRaw
    ? `/sign-up?website=${encodeURIComponent(websiteRaw)}`
    : "/sign-up"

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
  posthog.capture({
    distinctId: userId,
    event: "user_signed_up",
    properties: { email, website: websiteUrl },
  })
  await posthog.shutdown()

  if (!data.session) {
    return encodedRedirect(
      "success",
      signUpPath,
      "Thanks for signing up! Please check your email to confirm your account."
    )
  }

  const name =
    (websiteRaw && firstWordFromWebsite(websiteRaw)) ||
    deriveOrgNameFromEmail(email)

  try {
    await createOrganization(data.session.access_token, {
      name,
      slug: slugify(name),
      website_url: websiteUrl,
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
