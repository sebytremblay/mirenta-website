"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"

import { ChatComposer } from "@/components/chat/chat-composer"
import { startChatAction } from "@/lib/chat/actions"

export function ChatWelcome() {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleSubmit(value: string) {
    setError(null)
    setIsSubmitting(true)
    try {
      const result = await startChatAction(value)
      if (result.error || !result.conversationId) {
        setError(result.error ?? "Failed to start chat.")
        return
      }
      router.push(`/chat/${result.conversationId}`)
    } catch {
      setError("Failed to start chat.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4">
      <div className="flex w-full max-w-xl flex-col items-center gap-8">
        <h1 className="text-center text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          What should we work on?
        </h1>
        <div className="w-full space-y-3">
          <ChatComposer
            autoFocus
            className="w-full"
            onSubmit={handleSubmit}
            isSubmitting={isSubmitting}
            disabled={isSubmitting}
          />
          {error ? (
            <p className="text-center text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  )
}
