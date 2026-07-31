"use client"

import { CheckIcon, CircleDashedIcon, Loader2Icon } from "lucide-react"

import { isPlanComplete, type PlanItem } from "@/lib/chat/plan"
import { cn } from "@/lib/utils"

function PlanIcon({ status }: { status: PlanItem["status"] }) {
  if (status === "completed") {
    return <CheckIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
  }
  if (status === "in_progress") {
    return (
      <Loader2Icon
        className="size-3.5 shrink-0 animate-spin text-muted-foreground"
        aria-hidden
      />
    )
  }
  return (
    <CircleDashedIcon
      className="size-3.5 shrink-0 text-muted-foreground/60"
      aria-hidden
    />
  )
}

/**
 * The agent's `write_todos` plan. This is the main affordance for long turns:
 * it turns an open-ended wait into visible, bounded progress. Once every item
 * is done it collapses to a one-line summary so finished turns stay readable.
 */
export function AgentPlan({
  plan,
  className,
}: {
  plan: PlanItem[]
  className?: string
}) {
  if (plan.length === 0) return null

  const done = plan.filter((item) => item.status === "completed").length
  const complete = isPlanComplete(plan)

  const list = (
    <ul className="flex flex-col gap-1">
      {plan.map((item, index) => (
        <li
          key={`${index}:${item.content}`}
          className="flex items-start gap-2 text-xs"
        >
          <span className="mt-0.5">
            <PlanIcon status={item.status} />
          </span>
          <span
            className={cn(
              "min-w-0 flex-1 leading-snug",
              item.status === "completed" && "text-muted-foreground/70",
              item.status === "in_progress" && "text-foreground/80",
              item.status === "pending" && "text-muted-foreground"
            )}
          >
            {item.content}
          </span>
        </li>
      ))}
    </ul>
  )

  return (
    <div
      className={cn(
        "rounded-lg border border-border/70 bg-muted/30 px-3 py-2",
        className
      )}
      aria-label="Agent plan"
      aria-live={complete ? undefined : "polite"}
    >
      {complete ? (
        <details>
          <summary className="cursor-pointer select-none text-xs text-muted-foreground outline-none hover:text-foreground">
            Plan · {plan.length} {plan.length === 1 ? "step" : "steps"} done
          </summary>
          <div className="mt-2">{list}</div>
        </details>
      ) : (
        <>
          <p className="mb-1.5 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
            Plan · {done}/{plan.length}
          </p>
          {list}
        </>
      )}
    </div>
  )
}
