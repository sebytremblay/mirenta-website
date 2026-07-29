import { notFound, redirect } from "next/navigation"

import { requireAccessToken } from "@/lib/api/auth"
import { getKnowledgeArticle } from "@/lib/api/knowledge"
import { getPrimaryOrgId } from "@/lib/api/org"

export default async function KnowledgeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { accessToken } = await requireAccessToken()
  const orgId = await getPrimaryOrgId(accessToken)
  if (!orgId) redirect("/onboarding/name")

  const article = await getKnowledgeArticle(accessToken, orgId, id).catch(
    () => null
  )
  if (!article) notFound()

  return (
    <div className="flex flex-1 flex-col gap-2 p-8">
      <h1 className="text-xl font-medium text-foreground">{article.title}</h1>
      {article.summary ? (
        <p className="text-sm text-muted-foreground">{article.summary}</p>
      ) : null}
      <p className="mt-4 text-sm text-muted-foreground">
        Content viewer coming soon.
      </p>
    </div>
  )
}
