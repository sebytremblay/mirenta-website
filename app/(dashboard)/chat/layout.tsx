import { ChatSessionProvider } from "@/components/chat/chat-session"

export default function ChatLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <ChatSessionProvider>{children}</ChatSessionProvider>
}
