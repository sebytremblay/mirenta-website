"use client"

import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"

import { ChatComposer } from "@/components/chat/chat-composer"
import { startChatAction } from "@/lib/chat/actions"

export function ChatWelcome() {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function handleSubmit(value: string) {
    setError(null)
    startTransition(async () => {
      const result = await startChatAction(value)
      if (result.error || !result.conversationId) {
        setError(result.error ?? "Could not start chat")
        return
      }
      router.push(`/chat/${result.conversationId}`)
      router.refresh()
    })
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4">
      <div className="flex w-full max-w-xl flex-col items-center gap-8">
        <h1 className="text-center text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          What should we work on?
        </h1>
        <div className="w-full">
          {error ? (
            <p className="mb-2 text-center text-xs text-destructive">{error}</p>
          ) : null}
          <ChatComposer
            autoFocus
            className="w-full"
            onSubmit={handleSubmit}
            disabled={isPending}
          />
        </div>
      </div>
    </div>
  )
}
