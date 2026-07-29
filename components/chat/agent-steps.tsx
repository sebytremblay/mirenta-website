"use client"

import { CheckIcon, Loader2Icon, XIcon } from "lucide-react"

import type { AgentStep } from "@/lib/chat/active-path"
import { cn } from "@/lib/utils"

function formatJson(value: models.Json | string | undefined): string | null {
  if (value == null) return null
  if (typeof value === "string") return value
  try {
    return JSON.stringify(value, null, 2)
  } catch {
    return null
  }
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

export function AgentSteps({
  steps,
  className,
}: {
  steps: AgentStep[]
  className?: string
}) {
  if (steps.length === 0) return null

  const anyRunning = steps.some((step) => step.status === "running")

  return (
    <ul
      className={cn("flex flex-col gap-1.5 py-0.5", className)}
      aria-label="Agent steps"
      aria-live={anyRunning ? "polite" : undefined}
    >
      {steps.map((step) => {
        const output = formatJson(step.output)
        const args = formatJson(step.arguments)
        const detail = output ?? (step.status === "running" ? args : null)

        return (
          <li key={step.id} className="min-w-0">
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
      })}
    </ul>
  )
}
