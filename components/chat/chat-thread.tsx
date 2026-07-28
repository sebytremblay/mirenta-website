"use client"

import { Bubble, BubbleContent } from "@/components/ui/bubble"
import { Marker, MarkerContent } from "@/components/ui/marker"
import {
  Message,
  MessageContent,
} from "@/components/ui/message"
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller"

function messageText(message: models.IMessage): string {
  if (message.text_content) return message.text_content
  return message.content
    .filter((part): part is models.IMessageTextPart => part.type === "text")
    .map((part) => part.text)
    .join("\n")
}

function formatMarkerTime(iso: string): string {
  const date = new Date(iso)
  return date.toLocaleString(undefined, {
    weekday: "long",
    hour: "numeric",
    minute: "2-digit",
  })
}

export function ChatThread({
  messages,
  className,
}: {
  messages: models.IMessage[]
  className?: string
}) {
  const firstTimestamp = messages[0]?.created_at

  return (
    <MessageScrollerProvider>
      <MessageScroller className={className}>
        <MessageScrollerViewport>
          <MessageScrollerContent className="mx-auto w-full max-w-2xl gap-4 px-4 py-8">
            {firstTimestamp ? (
              <MessageScrollerItem id="marker-start">
                <Marker className="justify-center text-xs text-muted-foreground">
                  <MarkerContent>{formatMarkerTime(firstTimestamp)}</MarkerContent>
                </Marker>
              </MessageScrollerItem>
            ) : null}

            {messages.map((message, index) => {
              const isUser = message.role === "user"
              const text = messageText(message)
              const isLast = index === messages.length - 1

              return (
                <MessageScrollerItem
                  key={message.id}
                  id={message.id}
                  scrollAnchor={isLast}
                >
                  <Message align={isUser ? "end" : "start"}>
                    <MessageContent>
                      {isUser ? (
                        <Bubble variant="muted" align="end" className="max-w-[85%]">
                          <BubbleContent className="rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed text-foreground">
                            {text}
                          </BubbleContent>
                        </Bubble>
                      ) : (
                        <Bubble variant="ghost" align="start" className="max-w-full">
                          <BubbleContent className="text-[15px] leading-relaxed text-foreground">
                            {text}
                          </BubbleContent>
                        </Bubble>
                      )}
                    </MessageContent>
                  </Message>
                </MessageScrollerItem>
              )
            })}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  )
}
