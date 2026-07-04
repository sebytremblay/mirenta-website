import { MessageSquare, Phone as PhoneIcon } from "lucide-react"
import { Separator } from "@/components/ui/separator"
import { cn } from "@/lib/utils"
import { formatMessageTime, groupTimelineByChannel } from "@/lib/contacts/timeline"

export function ContactTimeline({
  entries,
}: {
  entries: models.IConversationTimelineEntry[]
}) {
  const timelineBlocks = groupTimelineByChannel(entries)

  return (
    <div className="flex flex-col gap-3 lg:col-span-2">
      <h2 className="text-sm font-semibold">Messages & Conversations</h2>
      <div className="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6">
        {timelineBlocks.length === 0 ? (
          <p className="text-sm text-muted-foreground">No conversations yet.</p>
        ) : (
          timelineBlocks.map((block, blockIndex) => (
            <div key={blockIndex} className="flex flex-col gap-4">
              {blockIndex > 0 && <Separator />}
              <div className="flex items-center gap-2">
                {block.channel === "sms" ? (
                  <MessageSquare className="size-4 text-muted-foreground" />
                ) : (
                  <PhoneIcon className="size-4 text-muted-foreground" />
                )}
                <span className="text-sm font-semibold">
                  {block.channel === "sms"
                    ? "Text Conversation"
                    : "Phone Conversation"}
                </span>
              </div>
              <div className="flex flex-col gap-3">
                {block.entries.map((entry, entryIndex) => (
                  <div
                    key={entryIndex}
                    className={cn(
                      "flex flex-col gap-1",
                      entry.speaker === "contact" ? "items-end" : "items-start"
                    )}
                  >
                    <div
                      className={cn(
                        "max-w-[80%] rounded-2xl px-4 py-3 text-sm",
                        entry.speaker === "contact"
                          ? "bg-foreground text-background"
                          : "bg-muted"
                      )}
                    >
                      {entry.content}
                    </div>
                    <span className="text-xs text-muted-foreground">
                      {entry.speaker === "contact" ? "User" : "AI"} •{" "}
                      {formatMessageTime(entry.occurred_at)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
