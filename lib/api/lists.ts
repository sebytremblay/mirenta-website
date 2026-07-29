import { apiFetch } from "@/lib/api/client"

export async function listLists(
  accessToken: string,
  orgId: string,
  kind?: string
): Promise<models.IList[]> {
  const query = kind ? `?kind=${encodeURIComponent(kind)}` : ""
  return apiFetch<models.IList[]>(
    `/organizations/${orgId}/lists${query}`,
    { accessToken }
  )
}

export async function getList(
  accessToken: string,
  listId: string
): Promise<models.IList> {
  return apiFetch<models.IList>(`/lists/${listId}`, { accessToken })
}

export async function listListItems(
  accessToken: string,
  listId: string
): Promise<models.IListItem[]> {
  return apiFetch<models.IListItem[]>(`/lists/${listId}/items`, {
    accessToken,
  })
}

export async function createList(
  accessToken: string,
  orgId: string,
  body: {
    name: string
    description?: string | null
    kind?: string
    icon?: string | null
    item_schema?: models.IListFieldSchema[]
    visibility?: models.Visibility
    metadata?: models.Json
  }
): Promise<models.IList> {
  return apiFetch<models.IList>(`/organizations/${orgId}/lists`, {
    accessToken,
    method: "POST",
    body,
  })
}

export async function updateList(
  accessToken: string,
  listId: string,
  body: {
    name?: string
    description?: string | null
    kind?: string
    icon?: string | null
    item_schema?: models.IListFieldSchema[]
    visibility?: models.Visibility
    metadata?: models.Json
  }
): Promise<models.IList> {
  return apiFetch<models.IList>(`/lists/${listId}`, {
    accessToken,
    method: "PATCH",
    body,
  })
}
