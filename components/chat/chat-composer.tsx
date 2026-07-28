"use client"

import { useRouter } from "next/navigation"
import { useState, type FormEvent, type KeyboardEvent } from "react"
import { SendIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"

export function ChatComposer({
  className,
  placeholder = "Ask me anything...",
  rounded = "xl",
  onSubmit,
  autoFocus = false,
}: {
  className?: string
  placeholder?: string
  rounded?: "xl" | "full"
  onSubmit?: (value: string) => void
  autoFocus?: boolean
}) {
  const router = useRouter()
  const [value, setValue] = useState("")

  function submit(text: string) {
    const trimmed = text.trim()
    if (!trimmed) return

    if (onSubmit) {
      onSubmit(trimmed)
      setValue("")
      return
    }

    const id = crypto.randomUUID()
    const params = new URLSearchParams({ q: trimmed })
    router.push(`/chat/${id}?${params.toString()}`)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    submit(value)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault()
      submit(value)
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
        rows={rounded === "full" ? 1 : 4}
        className={cn(
          "min-h-0 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0 md:text-sm",
          rounded === "full"
            ? "h-12 rounded-full py-3.5 pr-12 pl-5"
            : "min-h-28 rounded-2xl px-4 pt-4 pb-12"
        )}
        aria-label="Message"
      />
      <Button
        type="submit"
        size="icon-sm"
        variant="ghost"
        disabled={!value.trim()}
        className={cn(
          "absolute right-2.5 size-8 text-muted-foreground hover:text-foreground",
          rounded === "full" ? "bottom-2" : "bottom-2.5"
        )}
        aria-label="Send message"
      >
        <SendIcon className="size-4" />
      </Button>
    </form>
  )
}
