import { cn } from "@/lib/utils"

export function Message({
  role,
  children,
  className,
}: {
  role: models.MessageRole
  children: React.ReactNode
  className?: string
}) {
  const isHuman = role === "human"

  return (
    <div
      className={cn(
        "flex max-w-[85%] flex-col gap-1 rounded-xl px-3 py-2",
        isHuman ? "self-end bg-muted" : "self-start bg-primary/5",
        className
      )}
    >
      <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {isHuman ? "Contact" : "Agent"}
      </span>
      <div className="whitespace-pre-wrap text-sm text-foreground">{children}</div>
    </div>
  )
}

export function MessageThread({
  children,
  className,
}: {
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex flex-col gap-2", className)}>{children}</div>
  )
}
