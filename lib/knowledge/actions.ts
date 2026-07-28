"use server"

import { revalidatePath } from "next/cache"

import { ApiError } from "@/lib/api/client"
import {
  createKnowledgeArticle,
  updateKnowledgeArticle,
} from "@/lib/api/knowledge"
import { requireAccessToken } from "@/lib/api/auth"
import { getPrimaryOrgId } from "@/lib/api/org"
import { getPostHogClient } from "@/lib/posthog-server"

function slugify(title: string): string {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64)
}

export async function createArticleAction(
  formData: FormData
): Promise<{ error: string | null }> {
  const title = formData.get("title")?.toString()?.trim()
  const body = formData.get("body")?.toString() ?? ""

  if (!title) return { error: "Title is required." }

  try {
    const { accessToken, userId } = await requireAccessToken()
    const orgId = await getPrimaryOrgId(accessToken)
    if (!orgId) return { error: "No organization found." }

    const article = await createKnowledgeArticle(accessToken, orgId, {
      title,
      slug: slugify(title) || `article-${Date.now()}`,
      body,
      status: "draft",
      visibility: "organization",
    })

    const posthog = getPostHogClient()
    posthog.identify({ distinctId: userId })
    posthog.capture({
      distinctId: userId,
      event: "knowledge_article_created",
      properties: { user_id: userId, article_id: article.id },
    })
    await posthog.shutdown()

    revalidatePath("/knowledge")
    return { error: null }
  } catch (error) {
    const message =
      error instanceof ApiError ? error.message : "Failed to create article."
    return { error: message }
  }
}

export async function updateArticleAction(
  articleId: string,
  formData: FormData
): Promise<{ error: string | null }> {
  const title = formData.get("title")?.toString()?.trim()
  const body = formData.get("body")?.toString()

  try {
    const { accessToken } = await requireAccessToken()
    const orgId = await getPrimaryOrgId(accessToken)
    if (!orgId) return { error: "No organization found." }

    await updateKnowledgeArticle(accessToken, orgId, articleId, {
      ...(title ? { title, slug: slugify(title) } : {}),
      ...(body !== undefined ? { body } : {}),
    })

    revalidatePath("/knowledge")
    revalidatePath(`/knowledge/${articleId}`)
    return { error: null }
  } catch (error) {
    const message =
      error instanceof ApiError ? error.message : "Failed to update article."
    return { error: message }
  }
}
