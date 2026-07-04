import { User } from "lucide-react"

export function ContactHeader({
  contact,
  name,
}: {
  contact: models.IContact
  name: string
}) {
  return (
    <div className="flex items-center gap-4">
      <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-muted">
        <User className="size-6 text-muted-foreground" />
      </div>
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">{name}</h1>
          {contact.opted_out_at ? (
            <span className="text-xs font-medium text-muted-foreground">
              Opted out
            </span>
          ) : (
            <span className="flex items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400">
              <span className="size-1.5 rounded-full bg-emerald-500" />
              Active
            </span>
          )}
        </div>
        <span className="text-sm text-muted-foreground">
          Customer ID: #{contact.id}
        </span>
      </div>
    </div>
  )
}
