export function getContactDisplayName(
  contact: Pick<models.IContact, "first_name" | "last_name">
) {
  return (
    [contact.first_name, contact.last_name].filter(Boolean).join(" ") ||
    "Unnamed contact"
  )
}
