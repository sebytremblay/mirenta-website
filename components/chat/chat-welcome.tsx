import { ChatComposer } from "@/components/chat/chat-composer"

export function ChatWelcome() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4">
      <div className="flex w-full max-w-xl flex-col items-center gap-8">
        <h1 className="text-center text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
          What should we work on?
        </h1>
        <ChatComposer autoFocus className="w-full" />
      </div>
    </div>
  )
}
