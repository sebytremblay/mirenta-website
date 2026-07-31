"use client"

import type { Components } from "react-markdown"
import ReactMarkdown from "react-markdown"
import remarkGfm from "remark-gfm"

import { AgentPlan } from "@/components/chat/agent-plan"
import { AgentSteps } from "@/components/chat/agent-steps"
import { CreatedResourceAttachments } from "@/components/chat/created-resource-attachment"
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
import {
  isInFlight,
  messageText,
  visibleSteps,
  type AgentStep,
  type TranscriptItem,
} from "@/lib/chat/active-path"
import {
  createdResourcesFromSteps,
  type CreatedLibraryResource,
} from "@/lib/chat/created-resources"
import type { PlanItem } from "@/lib/chat/plan"
import { cn } from "@/lib/utils"

function formatMarkerTime(iso: string): string {
  const date = new Date(iso)
  return date.toLocaleString(undefined, {
    weekday: "long",
    hour: "numeric",
    minute: "2-digit",
  })
}

const markdownComponents: Components = {
  h1: ({ children }) => (
    <h1 className="mb-2 text-xl font-semibold tracking-tight last:mb-0">
      {children}
    </h1>
  ),
  h2: ({ children }) => (
    <h2 className="mb-2 mt-4 text-base font-semibold first:mt-0 last:mb-0">
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3 className="mb-1.5 mt-3 text-sm font-semibold first:mt-0 last:mb-0">
      {children}
    </h3>
  ),
  p: ({ children }) => (
    <p className="mb-3 text-[15px] leading-relaxed last:mb-0">{children}</p>
  ),
  ul: ({ children }) => (
    <ul className="mb-3 list-disc space-y-1 pl-5 text-[15px] leading-relaxed last:mb-0">
      {children}
    </ul>
  ),
  ol: ({ children }) => (
    <ol className="mb-3 list-decimal space-y-1 pl-5 text-[15px] leading-relaxed last:mb-0">
      {children}
    </ol>
  ),
  li: ({ children }) => <li className="leading-relaxed">{children}</li>,
  a: ({ href, children }) => (
    <a
      href={href}
      className="underline underline-offset-2"
      target="_blank"
      rel="noreferrer"
    >
      {children}
    </a>
  ),
  strong: ({ children }) => (
    <strong className="font-semibold">{children}</strong>
  ),
  blockquote: ({ children }) => (
    <blockquote className="mb-3 border-l-2 border-border pl-3 text-muted-foreground last:mb-0">
      {children}
    </blockquote>
  ),
  hr: () => <hr className="my-4 border-border" />,
  table: ({ children }) => (
    <div className="mb-3 overflow-x-auto last:mb-0">
      <table className="w-full border-collapse text-[14px]">{children}</table>
    </div>
  ),
  th: ({ children }) => (
    <th className="border border-border px-2.5 py-1.5 text-left font-medium">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="border border-border px-2.5 py-1.5 text-muted-foreground">
      {children}
    </td>
  ),
  pre: ({ children }) => (
    <pre className="mb-3 overflow-x-auto rounded-lg bg-muted p-3 text-[13px] leading-relaxed last:mb-0">
      {children}
    </pre>
  ),
  code: ({ className, children }) => {
    const isBlock = Boolean(className)
    if (isBlock) {
      return <code className={cn("font-mono", className)}>{children}</code>
    }
    return (
      <code className="rounded bg-muted px-1 py-0.5 font-mono text-[13px]">
        {children}
      </code>
    )
  },
}

function ChatMarkdown({
  text,
  className,
}: {
  text: string
  className?: string
}) {
  return (
    <div className={cn("min-w-0 text-[15px] leading-relaxed text-foreground", className)}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>
        {text}
      </ReactMarkdown>
    </div>
  )
}

function ThinkingDots() {
  return (
    <div className="flex items-center gap-1 py-1" aria-label="Thinking">
      <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground/70" />
      <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground/70 [animation-delay:150ms]" />
      <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground/70 [animation-delay:300ms]" />
    </div>
  )
}

function AssistantBody({
  message,
  steps,
  plan,
  onOpenResource,
  activeResourceId,
}: {
  message: models.IMessage
  steps: AgentStep[]
  plan: PlanItem[]
  onOpenResource?: (resource: CreatedLibraryResource) => void
  activeResourceId?: string | null
}) {
  const text = messageText(message)
  const streaming = isInFlight(message.status)
  const resources = createdResourcesFromSteps(steps)
  const timeline = visibleSteps(steps)

  const attachments =
    resources.length > 0 ? (
      <CreatedResourceAttachments
        resources={resources}
        onOpen={onOpenResource}
        activeId={activeResourceId}
      />
    ) : null

  // Live turns keep every step visible; finished ones collapse to a summary
  // line so a long research turn doesn't bury its own answer.
  const progress = (
    <>
      <AgentPlan plan={plan} />
      <AgentSteps
        steps={timeline}
        collapsed={!streaming}
        durationMs={message.latency_ms}
      />
    </>
  )

  if (message.status === "error") {
    const detail =
      message.error &&
      typeof message.error === "object" &&
      "message" in message.error
        ? String(message.error.message)
        : "Something went wrong generating a response."
    return (
      <div className="flex flex-col gap-2.5">
        {progress}
        {attachments}
        {/* Errors render in the bubble, never as a toast: a toast vanishes and
            leaves a half-finished message with no explanation. */}
        {text.trim() ? <ChatMarkdown text={text} /> : null}
        <p className="text-[15px] leading-relaxed text-destructive">{detail}</p>
      </div>
    )
  }

  if (message.status === "cancelled") {
    return (
      <div className="flex flex-col gap-2.5">
        {progress}
        {attachments}
        {/* Partial text survives a cancel — the backend persists it and the
            user may well have wanted what got written before they stopped. */}
        {text.trim() ? <ChatMarkdown text={text} /> : null}
        <p className="text-xs leading-relaxed text-muted-foreground">
          {text.trim() ? "Stopped." : "Generation stopped."}
        </p>
      </div>
    )
  }

  if (!text.trim() && streaming) {
    return (
      <div className="flex flex-col gap-2.5">
        {progress}
        {attachments}
        {/* Steps already communicate progress; keep dots only when none yet. */}
        {timeline.length === 0 && plan.length === 0 ? <ThinkingDots /> : null}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2.5">
      {progress}
      {attachments}
      {text.trim() ? (
        <div
          className={cn(
            streaming &&
              "[&>*:last-child]:after:ml-0.5 [&>*:last-child]:after:inline-block [&>*:last-child]:after:animate-pulse [&>*:last-child]:after:content-['▍']"
          )}
        >
          <ChatMarkdown text={text} />
        </div>
      ) : null}
    </div>
  )
}

export function ChatThread({
  items,
  className,
  onOpenResource,
  activeResourceId,
}: {
  items: TranscriptItem[]
  className?: string
  onOpenResource?: (resource: CreatedLibraryResource) => void
  activeResourceId?: string | null
}) {
  const firstTimestamp = items[0]?.message.created_at

  return (
    <MessageScrollerProvider autoScroll defaultScrollPosition="end">
      <MessageScroller className={cn("h-full min-h-0", className)}>
        <MessageScrollerViewport className="h-full">
          <MessageScrollerContent className="mx-auto w-full max-w-2xl gap-4 px-4 py-6">
            {firstTimestamp ? (
              <MessageScrollerItem id="marker-start">
                <Marker className="justify-center text-xs text-muted-foreground">
                  <MarkerContent>{formatMarkerTime(firstTimestamp)}</MarkerContent>
                </Marker>
              </MessageScrollerItem>
            ) : null}

            {items.map((item) => {
              const message = item.message
              const isUser = item.type === "user"
              const text = messageText(message)

              return (
                <MessageScrollerItem key={message.id} id={message.id}>
                  <Message align={isUser ? "end" : "start"}>
                    <MessageContent>
                      {isUser ? (
                        <Bubble variant="muted" align="end" className="max-w-[85%]">
                          <BubbleContent className="rounded-2xl px-4 py-2.5 text-[15px] leading-relaxed text-foreground">
                            <ChatMarkdown text={text} />
                          </BubbleContent>
                        </Bubble>
                      ) : (
                        <Bubble variant="ghost" align="start" className="max-w-full">
                          <BubbleContent>
                            <AssistantBody
                              message={message}
                              steps={item.steps}
                              plan={item.plan}
                              onOpenResource={onOpenResource}
                              activeResourceId={activeResourceId}
                            />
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
