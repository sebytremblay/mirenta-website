"use client"

import { useEffect, useState } from "react"
import { CheckIcon, Loader2Icon, XIcon } from "lucide-react"

import { truncate, type AgentStep } from "@/lib/chat/active-path"
import { cn, formatDuration } from "@/lib/utils"

/** Arguments can carry whole file bodies — never render one unbounded. */
const MAX_PREVIEW_CHARS = 1500

/** Only surface a wait once it's long enough that silence looks like a stall. */
const ELAPSED_VISIBLE_AFTER_MS = 8000

function formatJson(value: models.Json | string | undefined): string | null {
  if (value == null) return null
  const text = typeof value === "string" ? value : safeStringify(value)
  if (text == null) return null
  return truncate(text, MAX_PREVIEW_CHARS)
}

function safeStringify(value: models.Json): string | null {
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return null
  }
}

/** Re-render once a second while a step is running, for the elapsed hint. */
function useTicker(active: boolean): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!active) return
    // No sync setState here: the first tick lands within a second, well
    // before ELAPSED_VISIBLE_AFTER_MS makes the value visible.
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [active])

  return now
}

function StepIcon({ status }: { status: AgentStep["status"] }) {
  if (status === "running") {
    return (
      <Loader2Icon
        className="size-3.5 shrink-0 animate-spin text-muted-foreground"
        aria-hidden
      />
    )
  }
  if (status === "error") {
    return (
      <XIcon
        className="size-3.5 shrink-0 text-destructive"
        aria-hidden
      />
    )
  }
  return (
    <CheckIcon
      className="size-3.5 shrink-0 text-muted-foreground"
      aria-hidden
    />
  )
}

function StepRow({ step, now }: { step: AgentStep; now: number }) {
  // Scratchpad calls are the agent's turn-scoped notes — the chip says the
  // agent is busy and nothing more; its arguments are not user-facing.
  const previewable = step.kind !== "scratchpad"
  const output = previewable ? formatJson(step.output) : null
  const args = previewable ? formatJson(step.arguments) : null
  const detail = output ?? (step.status === "running" ? args : null)

  const elapsedMs = step.startedAt
    ? Math.max(0, now - new Date(step.startedAt).getTime())
    : null
  const elapsed =
    step.status === "running" &&
    elapsedMs != null &&
    elapsedMs >= ELAPSED_VISIBLE_AFTER_MS
      ? formatDuration(elapsedMs)
      : null

  return (
    <li className="min-w-0">
      <div className="flex items-start gap-2 text-xs text-muted-foreground">
        <span className="mt-0.5">
          <StepIcon status={step.status} />
        </span>
        <div className="min-w-0 flex-1">
          <p
            className={cn(
              "leading-snug",
              step.status === "running" && "text-foreground/80",
              step.status === "error" && "text-destructive"
            )}
          >
            {step.label}
            {step.detail ? (
              <span className="text-muted-foreground"> · {step.detail}</span>
            ) : null}
            {elapsed ? (
              <span className="text-muted-foreground/70 tabular-nums">
                {" "}
                · {elapsed}
              </span>
            ) : null}
          </p>
          {detail ? (
            <details className="mt-1">
              <summary className="cursor-pointer select-none text-[11px] text-muted-foreground/80 outline-none hover:text-muted-foreground">
                {step.status === "running" ? "Arguments" : "Details"}
              </summary>
              <pre className="mt-1 max-h-40 overflow-auto rounded-md bg-muted/60 px-2 py-1.5 font-mono text-[11px] leading-relaxed text-muted-foreground">
                {detail}
              </pre>
            </details>
          ) : null}
        </div>
      </div>
    </li>
  )
}

/**
 * Tool timeline for one assistant turn.
 *
 * While the turn runs, every step stays visible so the user can see what the
 * agent is doing. Once it ends the whole list collapses behind a one-line
 * summary — deep-agent turns produce many more tool rows than they used to,
 * and leaving them expanded buries the answers in machinery.
 */
export function AgentSteps({
  steps,
  className,
  collapsed = false,
  durationMs = null,
}: {
  steps: AgentStep[]
  className?: string
  /** Collapse to a summary line — set once the turn reaches a terminal state. */
  collapsed?: boolean
  /** Whole-turn wall clock from the assistant row's `latency_ms`. */
  durationMs?: number | null
}) {
  const anyRunning = steps.some((step) => step.status === "running")
  const now = useTicker(anyRunning)

  if (steps.length === 0) return null

  const list = (
    <ul
      className={cn("flex flex-col gap-1.5 py-0.5", collapsed && "mt-1.5")}
      aria-label="Agent steps"
      aria-live={anyRunning ? "polite" : undefined}
    >
      {steps.map((step) => (
        <StepRow key={step.id} step={step} now={now} />
      ))}
    </ul>
  )

  if (!collapsed) {
    return <div className={className}>{list}</div>
  }

  const duration = formatDuration(durationMs)
  const summary = [
    `Used ${steps.length} ${steps.length === 1 ? "tool" : "tools"}`,
    duration,
  ]
    .filter(Boolean)
    .join(" · ")

  return (
    <details className={cn("min-w-0", className)}>
      <summary className="cursor-pointer select-none text-xs text-muted-foreground outline-none hover:text-foreground">
        {summary}
      </summary>
      {list}
    </details>
  )
}
