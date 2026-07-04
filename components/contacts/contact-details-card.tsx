import { formatDate } from "@/lib/utils"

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
          <span className="text-sm text-muted-foreground">First Seen At</span>
          <span className="text-sm font-medium">
            {formatDate(contact.first_seen_at)}
          </span>
        </div>
        <div className="flex items-center justify-between py-3">
          <span className="text-sm text-muted-foreground">Last Seen At</span>
          <span className="text-sm font-medium">
            {formatDate(contact.last_seen_at)}
          </span>
        </div>
        {contact.opted_out_at && (
          <div className="flex items-center justify-between py-3">
            <span className="text-sm text-muted-foreground">Opted Out</span>
            <span className="text-sm font-medium">
              {formatDate(contact.opted_out_at)}
            </span>
          </div>
        )}
        <div className="flex items-center justify-between py-3">
          <span className="text-sm text-muted-foreground">Status</span>
          <span className="text-sm font-medium">
            {contact.opted_out_at ? "Opted out" : "Active"}
          </span>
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
