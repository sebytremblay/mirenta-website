import { apiFetch } from "@/lib/api/client"

export async function listLists(
  accessToken: string,
  orgId: string
): Promise<models.IList[]> {
  return apiFetch<models.IList[]>(`/organizations/${orgId}/lists`, {
    accessToken,
  })
}

export async function getList(
  accessToken: string,
  orgId: string,
  listId: string
): Promise<models.IList> {
  const lists = await listLists(accessToken, orgId)
  const list = lists.find((entry) => entry.id === listId)
  if (!list) {
    throw new Error("List not found")
  }
  return list
}
