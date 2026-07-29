import { notFound } from "next/navigation"

import { LibraryResourceView } from "@/components/library/library-resource-view"
import { requireAccessToken } from "@/lib/api/auth"
import { getPrimaryOrgId } from "@/lib/api/org"
import { loadLibraryResource } from "@/lib/library/resource"

export default async function LibraryItemPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const { accessToken } = await requireAccessToken()
  const orgId = await getPrimaryOrgId(accessToken)
  const resource = await loadLibraryResource(accessToken, orgId, id)

  if (!resource) notFound()

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <LibraryResourceView resource={resource} size="full" />
    </div>
  )
}
