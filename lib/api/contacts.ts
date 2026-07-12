import { apiFetch } from "@/lib/api/client"

export async function listContacts(
  accessToken: string,
  orgId: string
): Promise<models.IContact[]> {
  return apiFetch<models.IContact[]>(`/organizations/${orgId}/contacts`, {
    accessToken,
  })
}

export async function getContact(
  accessToken: string,
  orgId: string,
  contactId: string
): Promise<models.IContact> {
  return apiFetch<models.IContact>(
    `/organizations/${orgId}/contacts/${contactId}`,
    { accessToken }
  )
}

export async function createContact(
  accessToken: string,
  orgId: string,
  body: {
    first_name?: string | null
    last_name?: string | null
    phone?: string | null
    email?: string | null
    external_id?: string | null
    timezone?: string
    status?: models.ContactStatus
    attributes?: Record<string, unknown>
  }
): Promise<models.IContact> {
  return apiFetch<models.IContact>(`/organizations/${orgId}/contacts`, {
    accessToken,
    method: "POST",
    body,
  })
}

export async function getContactTimeline(
  accessToken: string,
  orgId: string,
  contactId: string
): Promise<models.ITimelineEntry[]> {
  return apiFetch<models.ITimelineEntry[]>(
    `/organizations/${orgId}/contacts/${contactId}/timeline`,
    { accessToken }
  )
}
