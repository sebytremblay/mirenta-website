"use server"

import { revalidatePath } from "next/cache"
import { requireAccessToken } from "@/lib/api/auth"
import { ApiError } from "@/lib/api/client"
import { createContact } from "@/lib/api/contacts"
import { getPrimaryOrgId } from "@/lib/api/org"

export async function createContactAction(formData: FormData) {
  const name = formData.get("name")?.toString().trim()
  const phone = formData.get("phone")?.toString().trim()

  if (!name) return { error: "Name is required." }

  const { accessToken } = await requireAccessToken()

  try {
    const orgId = await getPrimaryOrgId(accessToken)
    if (!orgId) return { error: "No organization found." }

    const [first_name, ...rest] = name.split(" ")
    const last_name = rest.join(" ") || null

    await createContact(accessToken, orgId, {
      first_name,
      last_name,
      phone: phone || null,
    })
  } catch (error) {
    const message = error instanceof ApiError ? error.message : "Failed to create contact."
    return { error: message }
  }

  revalidatePath("/contacts")
  return { error: null }
}

interface CsvContactRow {
  first_name?: string
  last_name?: string
  phone?: string
  email?: string
}

export async function createContactsFromCsvAction(rows: CsvContactRow[]) {
  const { accessToken } = await requireAccessToken()

  try {
    const orgId = await getPrimaryOrgId(accessToken)
    if (!orgId) return { error: "No organization found.", count: 0 }

    const contacts = rows
      .filter((row) => row.first_name?.trim())
      .map((row) => ({
        first_name: row.first_name!.trim(),
        last_name: row.last_name?.trim() || null,
        phone: row.phone?.trim() || null,
        email: row.email?.trim() || null,
      }))

    if (!contacts.length) return { error: "No valid contacts found in file.", count: 0 }

    for (const contact of contacts) {
      await createContact(accessToken, orgId, contact)
    }

    revalidatePath("/contacts")
    return { error: null, count: contacts.length }
  } catch (error) {
    const message = error instanceof ApiError ? error.message : "Failed to import contacts."
    return { error: message, count: 0 }
  }
}
