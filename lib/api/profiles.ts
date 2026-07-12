import { apiFetch } from "@/lib/api/client"

export async function getMyProfile(
  accessToken: string
): Promise<models.IProfile> {
  return apiFetch<models.IProfile>("/profiles/me", { accessToken })
}

export async function updateMyProfile(
  accessToken: string,
  body: {
    full_name?: string | null
    avatar_url?: string | null
    onboarding_completed?: boolean
  }
): Promise<models.IProfile> {
  return apiFetch<models.IProfile>("/profiles/me", {
    accessToken,
    method: "PATCH",
    body,
  })
}
