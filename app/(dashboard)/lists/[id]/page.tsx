import { notFound, redirect } from "next/navigation"

import { requireAccessToken } from "@/lib/api/auth"
import { getList } from "@/lib/api/lists"
import { getPrimaryOrgId } from "@/lib/api/org"

export default async function ListDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { accessToken } = await requireAccessToken()
  const orgId = await getPrimaryOrgId(accessToken)
  if (!orgId) redirect("/onboarding/name")

  const list = await getList(accessToken, orgId, id).catch(() => null)
  if (!list) notFound()

  return (
    <div className="flex flex-1 flex-col gap-2 p-8">
      <h1 className="text-xl font-medium text-foreground">{list.name}</h1>
      {list.description ? (
        <p className="text-sm text-muted-foreground">{list.description}</p>
      ) : null}
      <p className="mt-4 text-sm text-muted-foreground">
        {list.item_count} item{list.item_count === 1 ? "" : "s"} · detail view
        coming soon.
      </p>
    </div>
  )
}
