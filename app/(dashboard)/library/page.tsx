import { requireAccessToken } from "@/lib/api/auth"
import { listKnowledgeArticles } from "@/lib/api/knowledge"
import { listLists } from "@/lib/api/lists"
import { getPrimaryOrgId } from "@/lib/api/org"
import {
  LibraryTable,
  type LibraryRow,
} from "@/components/library/library-table"

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>
}) {
  const { type } = await searchParams
  const filter =
    type === "list" || type === "knowledge" ? type : null

  const { accessToken } = await requireAccessToken()
  const orgId = await getPrimaryOrgId(accessToken)

  let items: LibraryRow[] = []

  if (orgId) {
    const shouldLoadLists = filter !== "knowledge"
    const shouldLoadDocs = filter !== "list"

    const [articles, lists] = await Promise.all([
      shouldLoadDocs
        ? listKnowledgeArticles(accessToken, orgId)
        : Promise.resolve([] as models.IKnowledgeArticle[]),
      shouldLoadLists
        ? listLists(accessToken, orgId)
        : Promise.resolve([] as models.IList[]),
    ])

    items = [
      ...lists.map(
        (list): LibraryRow => ({
          id: list.id,
          title: list.name,
          type: "list",
          summary: list.description,
          updated_at: list.updated_at,
        })
      ),
      ...articles.map(
        (article): LibraryRow => ({
          id: article.id,
          title: article.title,
          type: "knowledge",
          summary: article.summary,
          updated_at: article.updated_at,
        })
      ),
    ].sort(
      (a, b) =>
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    )
  }

  const title =
    filter === "list" ? "Lists" : filter === "knowledge" ? "Docs" : "Library"

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex h-12 shrink-0 items-center border-b border-border px-4">
        <h1 className="text-sm font-medium">{title}</h1>
      </header>
      <div className="min-h-0 flex-1 overflow-auto p-4">
        <LibraryTable items={items} emptyLabel={
          filter === "list"
            ? "No lists yet."
            : filter === "knowledge"
              ? "No docs yet."
              : undefined
        } />
      </div>
    </div>
  )
}
