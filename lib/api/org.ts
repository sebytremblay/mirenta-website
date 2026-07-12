import { listOrganizations } from "@/lib/api/organizations"

/** Resolve the caller's primary (first) organization via membership. */
export async function getPrimaryOrgId(
  accessToken: string
): Promise<string | null> {
  const orgs = await listOrganizations(accessToken)
  return orgs[0]?.id ?? null
}

export async function requirePrimaryOrgId(
  accessToken: string
): Promise<string> {
  const orgId = await getPrimaryOrgId(accessToken)
  if (!orgId) {
    throw new Error("No organization found.")
  }
  return orgId
}
