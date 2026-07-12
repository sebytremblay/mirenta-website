"use server"

import { revalidatePath } from "next/cache"
import { requireAccessToken } from "@/lib/api/auth"
import { ApiError } from "@/lib/api/client"
import { createKnowledge, updateKnowledge } from "@/lib/api/knowledge"
import { getPrimaryOrgId } from "@/lib/api/org"

export async function createKnowledgeAction(formData: FormData) {
  const title = formData.get("name")?.toString().trim()
  const content = formData.get("content")?.toString().trim()

  if (!title) return { error: "Name is required." }
  if (!content) return { error: "Content is required." }

  const { accessToken } = await requireAccessToken()

  try {
    const orgId = await getPrimaryOrgId(accessToken)
    if (!orgId) return { error: "No organization found." }

    await createKnowledge(accessToken, orgId, {
      title,
      content,
      kind: "general",
    })
  } catch (error) {
    const message =
      error instanceof ApiError ? error.message : "Failed to create knowledge entry."
    return { error: message }
  }

  revalidatePath("/knowledge")
  return { error: null }
}

export async function updateKnowledgeAction(id: string, formData: FormData) {
  const title = formData.get("name")?.toString().trim()
  const content = formData.get("content")?.toString().trim()

  if (!title) return { error: "Name is required." }
  if (!content) return { error: "Content is required." }

  const { accessToken } = await requireAccessToken()

  try {
    const orgId = await getPrimaryOrgId(accessToken)
    if (!orgId) return { error: "No organization found." }

    await updateKnowledge(accessToken, orgId, id, { title, content })
  } catch (error) {
    const message =
      error instanceof ApiError ? error.message : "Failed to update knowledge entry."
    return { error: message }
  }

  revalidatePath(`/knowledge/${id}`)
  revalidatePath("/knowledge")
  return { error: null }
}
