import { ApiError } from "@/lib/api/client"
import { getKnowledgeArticle } from "@/lib/api/knowledge"
import { getList, listListItems } from "@/lib/api/lists"

export type LibraryResourcePayload =
  | { kind: "list"; list: models.IList; items: models.IListItem[] }
  | { kind: "knowledge"; article: models.IKnowledgeArticle }

export type LibraryResourceSize = "full" | "half"

export type LibraryResourceType = LibraryResourcePayload["kind"]

async function tryGetList(accessToken: string, id: string) {
  try {
    return await getList(accessToken, id)
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

async function tryGetArticle(
  accessToken: string,
  orgId: string,
  id: string
) {
  try {
    return await getKnowledgeArticle(accessToken, orgId, id)
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null
    throw error
  }
}

/** Load a list or knowledge article for the shared library resource viewer. */
export async function loadLibraryResource(
  accessToken: string,
  orgId: string | null,
  id: string,
  type?: LibraryResourceType
): Promise<LibraryResourcePayload | null> {
  if (type === "list" || !type) {
    const list = await tryGetList(accessToken, id)
    if (list) {
      const items = await listListItems(accessToken, id)
      return { kind: "list", list, items }
    }
    if (type === "list") return null
  }

  if (!orgId) return null

  const article = await tryGetArticle(accessToken, orgId, id)
  if (article) return { kind: "knowledge", article }

  return null
}
