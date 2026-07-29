import { apiFetch } from "@/lib/api/client"

export async function listKnowledgeArticles(
  accessToken: string,
  orgId: string
): Promise<models.IKnowledgeArticle[]> {
  return apiFetch<models.IKnowledgeArticle[]>(
    `/organizations/${orgId}/knowledge`,
    { accessToken }
  )
}

export async function getKnowledgeArticle(
  accessToken: string,
  orgId: string,
  articleId: string
): Promise<models.IKnowledgeArticle> {
  return apiFetch<models.IKnowledgeArticle>(
    `/organizations/${orgId}/knowledge/${articleId}`,
    { accessToken }
  )
}

export async function createKnowledgeArticle(
  accessToken: string,
  orgId: string,
  body: {
    title: string
    slug: string
    body?: string
    summary?: string | null
    tags?: string[]
    status?: models.ArticleStatus
    visibility?: models.Visibility
    source_url?: string | null
    metadata?: models.Json
  }
): Promise<models.IKnowledgeArticle> {
  return apiFetch<models.IKnowledgeArticle>(
    `/organizations/${orgId}/knowledge`,
    {
      accessToken,
      method: "POST",
      body,
    }
  )
}

export async function updateKnowledgeArticle(
  accessToken: string,
  orgId: string,
  articleId: string,
  body: {
    title?: string
    slug?: string
    body?: string
    summary?: string | null
    tags?: string[]
    status?: models.ArticleStatus
    visibility?: models.Visibility
    source_url?: string | null
    metadata?: models.Json
  }
): Promise<models.IKnowledgeArticle> {
  return apiFetch<models.IKnowledgeArticle>(
    `/organizations/${orgId}/knowledge/${articleId}`,
    {
      accessToken,
      method: "PATCH",
      body,
    }
  )
}
