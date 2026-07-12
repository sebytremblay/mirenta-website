export function formatContactStatus(status: models.ContactStatus): string {
  switch (status) {
    case "dnc":
      return "Opted out"
    case "active":
      return "Active"
    case "paused":
      return "Paused"
    case "archived":
      return "Archived"
    default:
      return status
  }
}

export function isContactOptedOut(status: models.ContactStatus): boolean {
  return status === "dnc"
}
