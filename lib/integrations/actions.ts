"use server"

import { redirect } from "next/navigation"
import { requireAccessToken } from "@/lib/api/auth"
import { getPrimaryOrgId } from "@/lib/api/org"
import { ApiError } from "@/lib/api/client"
import { startGoogleConnect } from "@/lib/api/integrations"

export async function connectGoogleAction() {
  const { accessToken } = await requireAccessToken()

  let authorizeUrl: string
  try {
    const orgId = await getPrimaryOrgId(accessToken)
    if (!orgId) {
      throw new Error("No organization found.")
    }

    const response = await startGoogleConnect(accessToken, orgId)
    authorizeUrl = response.authorize_url
  } catch (error) {
    const message =
      error instanceof ApiError ? error.message : "Failed to connect Google account."
    throw new Error(message)
  }

  // redirect() throws NEXT_REDIRECT as control flow, so it must stay outside the
  // try/catch above — otherwise the catch swallows it and reports a false error.
  redirect(authorizeUrl)
}
