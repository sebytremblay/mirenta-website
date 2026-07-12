import { apiFetch } from "@/lib/api/client"

export async function listOrganizations(
  accessToken: string
): Promise<models.IOrganization[]> {
  return apiFetch<models.IOrganization[]>("/organizations", { accessToken })
}

export async function createOrganization(
  accessToken: string,
  body: {
    name: string
    slug: string
    website_url?: string | null
    phone?: string | null
    timezone?: string
  }
): Promise<models.IOrganization> {
  return apiFetch<models.IOrganization>("/organizations", {
    accessToken,
    method: "POST",
    body,
  })
}

export async function updateOrganization(
  accessToken: string,
  orgId: string,
  body: {
    name?: string
    website_url?: string | null
    phone?: string | null
    timezone?: string | null
  }
): Promise<models.IOrganization> {
  return apiFetch<models.IOrganization>(`/organizations/${orgId}`, {
    accessToken,
    method: "PATCH",
    body,
  })
}
