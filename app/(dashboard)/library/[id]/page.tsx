import { notFound } from "next/navigation"

import { KnowledgeArticleView } from "@/components/library/knowledge-article-view"
import { ListDetailView } from "@/components/library/list-detail-view"
import { ApiError } from "@/lib/api/client"
import { requireAccessToken } from "@/lib/api/auth"
import { getKnowledgeArticle } from "@/lib/api/knowledge"
import { getList, listListItems } from "@/lib/api/lists"
import { getPrimaryOrgId } from "@/lib/api/org"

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

export default async function LibraryItemPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { accessToken } = await requireAccessToken()
  const orgId = await getPrimaryOrgId(accessToken)

  const list = await tryGetList(accessToken, id)
  if (list) {
    const items = await listListItems(accessToken, id)
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <ListDetailView list={list} items={items} />
      </div>
    )
  }

  if (!orgId) notFound()

  const article = await tryGetArticle(accessToken, orgId, id)
  if (article) {
    return (
      <div className="flex min-h-0 flex-1 flex-col">
        <KnowledgeArticleView article={article} />
      </div>
    )
  }

  notFound()
}
