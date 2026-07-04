"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

export async function createContactAction(formData: FormData) {
  const name = formData.get("name")?.toString().trim()
  const phone = formData.get("phone")?.toString().trim()

  if (!name) return { error: "Name is required." }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/sign-in")

  const { data: membership } = await supabase
    .from("organization_members")
    .select("org_id")
    .eq("user_id", user.id)
    .single()

  if (!membership) return { error: "No organization found." }

  const [first_name, ...rest] = name.split(" ")
  const last_name = rest.join(" ") || null

  const { error } = await supabase.from("contacts").insert({
    org_id: membership.org_id,
    first_name,
    last_name,
    phone: phone || null,
  })

  if (error) return { error: error.message }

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
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/sign-in")

  const { data: membership } = await supabase
    .from("organization_members")
    .select("org_id")
    .eq("user_id", user.id)
    .single()

  if (!membership) return { error: "No organization found.", count: 0 }

  const contacts = rows
    .filter((row) => row.first_name?.trim())
    .map((row) => ({
      org_id: membership.org_id,
      first_name: row.first_name!.trim(),
      last_name: row.last_name?.trim() || null,
      phone: row.phone?.trim() || null,
      email: row.email?.trim() || null,
    }))

  if (!contacts.length) return { error: "No valid contacts found in file.", count: 0 }

  const { error } = await supabase.from("contacts").insert(contacts)

  if (error) return { error: error.message, count: 0 }

  revalidatePath("/contacts")
  return { error: null, count: contacts.length }
}
