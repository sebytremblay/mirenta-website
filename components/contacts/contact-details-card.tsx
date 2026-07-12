import { formatDate } from "@/lib/utils"
import { formatContactStatus } from "@/lib/contacts/status"

export function ContactDetailsCard({ contact }: { contact: models.IContact }) {
  return (
    <div className="flex flex-col gap-3 lg:col-span-1">
      <h2 className="text-sm font-semibold">Details</h2>
      <div className="flex w-full flex-col divide-y divide-border rounded-2xl border border-border bg-card px-5">
        <div className="flex items-center justify-between py-3">
          <span className="text-sm text-muted-foreground">Email</span>
          <span className="text-sm font-medium">{contact.email ?? "—"}</span>
        </div>
        <div className="flex items-center justify-between py-3">
          <span className="text-sm text-muted-foreground">Phone</span>
          <span className="text-sm font-medium">{contact.phone ?? "—"}</span>
        </div>
        <div className="flex items-center justify-between py-3">
          <span className="text-sm text-muted-foreground">Status</span>
          <span className="text-sm font-medium">
            {formatContactStatus(contact.status)}
          </span>
        </div>
        <div className="flex items-center justify-between py-3">
          <span className="text-sm text-muted-foreground">Timezone</span>
          <span className="text-sm font-medium">{contact.timezone}</span>
        </div>
        <div className="flex items-center justify-between py-3">
          <span className="text-sm text-muted-foreground">Added</span>
          <span className="text-sm font-medium">
            {formatDate(contact.created_at)}
          </span>
        </div>
      </div>
    </div>
  )
}
