import { Separator } from "@/components/ui/separator"
import { Message, MessageThread } from "@/components/shared/message"
import {
  formatMessageTime,
  formatTimelineKind,
  timelineEntryDetail,
  timelineEntryTranscript,
} from "@/lib/contacts/timeline"

export function ContactTimeline({
  entries,
}: {
  entries: models.ITimelineEntry[]
}) {
  const ordered = [...entries].sort(
    (a, b) =>
      new Date(a.occurred_at).getTime() - new Date(b.occurred_at).getTime()
  )

  return (
    <div className="flex flex-col gap-3 lg:col-span-2">
      <h2 className="text-sm font-semibold">Activity</h2>
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6">
        {ordered.length === 0 ? (
          <p className="text-sm text-muted-foreground">No activity yet.</p>
        ) : (
          ordered.map((entry, index) => {
            const transcript = timelineEntryTranscript(entry)
            const detail =
              transcript.length === 0 ? timelineEntryDetail(entry) : null

            return (
              <div key={entry.id} className="flex flex-col gap-2">
                {index > 0 && <Separator />}
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                      {formatTimelineKind(entry.kind)}
                    </span>
                    <span className="text-sm font-medium">{entry.label}</span>
                    {detail && (
                      <span className="text-sm text-muted-foreground">
                        {detail}
                      </span>
                    )}
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatMessageTime(entry.occurred_at)}
                  </span>
                </div>
                {transcript.length > 0 && (
                  <MessageThread className="mt-1">
                    {transcript.map((message, messageIndex) => (
                      <Message
                        key={`${entry.id}-${messageIndex}`}
                        role={message.role}
                      >
                        {message.content}
                      </Message>
                    ))}
                  </MessageThread>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
