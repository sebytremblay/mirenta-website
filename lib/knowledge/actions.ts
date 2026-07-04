"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

export async function createKnowledgeAction(formData: FormData) {
  const name = formData.get("name")?.toString().trim()
  const content = formData.get("content")?.toString().trim()

  if (!name) return { error: "Name is required." }
  if (!content) return { error: "Content is required." }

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

  const { error } = await supabase.from("knowledge").insert({
    org_id: membership.org_id,
    name,
    content,
  })

  if (error) return { error: error.message }

  revalidatePath("/knowledge")
  return { error: null }
}

export async function updateKnowledgeAction(id: string, formData: FormData) {
  const name = formData.get("name")?.toString().trim()
  const content = formData.get("content")?.toString().trim()

  if (!name) return { error: "Name is required." }
  if (!content) return { error: "Content is required." }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) redirect("/sign-in")

  const { error } = await supabase
    .from("knowledge")
    .update({ name, content })
    .eq("id", id)

  if (error) return { error: error.message }

  revalidatePath(`/knowledge/${id}`)
  revalidatePath("/knowledge")
  return { error: null }
}
