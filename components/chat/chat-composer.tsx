"use client"

import {
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react"
import { Loader2Icon, SendIcon, SquareIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

export function ChatComposer({
  className,
  placeholder = "Ask me anything...",
  rounded = "xl",
  onSubmit,
  onCancel,
  autoFocus = false,
  disabled = false,
  isStreaming = false,
  isStopping = false,
}: {
  className?: string
  placeholder?: string
  rounded?: "xl" | "full"
  onSubmit: (value: string) => void | Promise<void>
  onCancel?: () => void | Promise<void>
  autoFocus?: boolean
  disabled?: boolean
  isStreaming?: boolean
  /** Cancel accepted locally, waiting on the API to confirm. */
  isStopping?: boolean
}) {
  const [value, setValue] = useState("")
  const [submitting, setSubmitting] = useState(false)

  const busy = disabled || submitting

  async function submit(text: string) {
    const trimmed = text.trim()
    if (!trimmed || busy || isStreaming) return

    setSubmitting(true)
    setValue("")
    try {
      await onSubmit(trimmed)
    } finally {
      setSubmitting(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void submit(value)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault()
      void submit(value)
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={cn(
        "relative w-full border border-border bg-background shadow-sm",
        rounded === "full" ? "rounded-full" : "rounded-2xl",
        className
      )}
    >
      <Textarea
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        autoFocus={autoFocus}
        disabled={busy}
        rows={rounded === "full" ? 1 : 4}
        className={cn(
          "min-h-0 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0 md:text-sm",
          rounded === "full"
            ? "h-12 rounded-full py-3.5 pr-12 pl-5"
            : "min-h-28 rounded-2xl px-4 pt-4 pb-12"
        )}
        aria-label="Message"
      />
      {(isStreaming || isStopping) && onCancel ? (
        // Stop stays a first-class control for the whole turn — long agent
        // turns are exactly when the user needs it — and flips optimistically
        // so the click registers before the API confirms.
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          onClick={() => void onCancel()}
          disabled={isStopping}
          className={cn(
            "absolute right-2.5 size-8 text-muted-foreground hover:text-foreground",
            rounded === "full" ? "bottom-2" : "bottom-2.5"
          )}
          aria-label={isStopping ? "Stopping" : "Stop generating"}
        >
          {isStopping ? (
            <Loader2Icon className="size-4 animate-spin" />
          ) : (
            <SquareIcon className="size-3.5 fill-current" />
          )}
        </Button>
      ) : (
        <Button
          type="submit"
          size="icon-sm"
          variant="ghost"
          disabled={!value.trim() || busy}
          className={cn(
            "absolute right-2.5 size-8 text-muted-foreground hover:text-foreground",
            rounded === "full" ? "bottom-2" : "bottom-2.5"
          )}
          aria-label="Send message"
        >
          {busy ? (
            <Loader2Icon className="size-4 animate-spin" />
          ) : (
            <SendIcon className="size-4" />
          )}
        </Button>
      )}
    </form>
  )
}
