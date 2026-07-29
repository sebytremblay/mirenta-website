"use server"

import { requireAccessToken } from "@/lib/api/auth"
import { ApiError } from "@/lib/api/client"
import { getPrimaryOrgId } from "@/lib/api/org"
import {
  loadLibraryResource,
  type LibraryResourcePayload,
  type LibraryResourceType,
} from "@/lib/library/resource"

export async function loadLibraryResourceAction(
  id: string,
  type?: LibraryResourceType
): Promise<{ resource: LibraryResourcePayload | null; error: string | null }> {
  if (!id.trim()) {
    return { resource: null, error: "Missing resource id." }
  }

  try {
    const { accessToken } = await requireAccessToken()
    const orgId = await getPrimaryOrgId(accessToken)
    const resource = await loadLibraryResource(
      accessToken,
      orgId,
      id,
      type
    )
    if (!resource) {
      return { resource: null, error: "Resource not found." }
    }
    return { resource, error: null }
  } catch (error) {
    if (error instanceof ApiError) {
      return { resource: null, error: error.message }
    }
    throw error
  }
}
