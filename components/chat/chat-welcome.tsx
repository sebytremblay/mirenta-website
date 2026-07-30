"use client"

import { useEffect, useState, useTransition } from "react"

import { ChatComposer } from "@/components/chat/chat-composer"
import { ChatConversation } from "@/components/chat/chat-conversation"
import { useChatSession } from "@/components/chat/chat-session"

export function ChatWelcome() {
  const { session, startNewChat, clearSession } = useChatSession()
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  // Mounting /chat is "new chat". Clear a leftover thread, but never an
  // in-flight first turn that is still replacing the URL to /chat/[id].
  useEffect(() => {
    if (!session?.isStreaming) {
      clearSession()
    }
    // Mount-only: must not re-run when the new-chat stream updates session.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only
  }, [])

  function handleSubmit(value: string) {
    setError(null)
    startTransition(async () => {
      const startError = await startNewChat(value)
      if (startError) setError(startError)
    })
  }

  // Show the live thread immediately while the URL catches up to /chat/[id].
  // Session is already owned by the provider — do not re-bind props into it.
  // Keep showing it even after the turn finishes (fast responses can resolve
  // before router.replace's navigation lands), so we don't flash back to the
  // empty welcome form.
  if (session?.isStreaming || (session && session.messages.length > 0)) {
    return (
      <ChatConversation
        conversation={session.conversation}
        initialMessages={session.messages}
        bindSession={false}
      />
    )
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
