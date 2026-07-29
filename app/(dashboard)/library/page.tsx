import { requireAccessToken } from "@/lib/api/auth"
import { listKnowledgeArticles } from "@/lib/api/knowledge"
import { listLists } from "@/lib/api/lists"
import { getPrimaryOrgId } from "@/lib/api/org"
import {
  LibraryTable,
  type LibraryRow,
} from "@/components/library/library-table"

export default async function LibraryPage() {
  const { accessToken } = await requireAccessToken()
  const orgId = await getPrimaryOrgId(accessToken)

  let items: LibraryRow[] = []

  if (orgId) {
    const [articles, lists] = await Promise.all([
      listKnowledgeArticles(accessToken, orgId),
      listLists(accessToken, orgId),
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

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex h-12 shrink-0 items-center border-b border-border px-4">
        <h1 className="text-sm font-medium">Library</h1>
      </header>
      <div className="min-h-0 flex-1 overflow-auto p-4">
        <LibraryTable items={items} />
      </div>
    </div>
  )
}
