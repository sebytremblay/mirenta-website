import { apiFetch } from "@/lib/api/client"

export async function getGoogleStatus(
  accessToken: string,
  orgId: string
): Promise<models.IGoogleConnection> {
  return apiFetch<models.IGoogleConnection>(
    `/integrations/google/status?org_id=${orgId}`,
    { accessToken }
  )
}

export async function startGoogleConnect(
  accessToken: string,
  orgId: string
): Promise<{ authorize_url: string }> {
  return apiFetch<{ authorize_url: string }>(
    `/integrations/google/start?org_id=${orgId}`,
    { accessToken }
  )
}
