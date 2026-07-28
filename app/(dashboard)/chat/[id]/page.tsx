import { ChatConversation } from "@/components/chat/chat-conversation"

function buildDemoMessages(
  conversationId: string,
  organizationId: string,
  prompt: string | null
): models.IMessage[] {
  const now = Date.now()
  const userText =
    prompt?.trim() || "Build me a lead list for enterprise SaaS companies"
  const assistantText =
    "I'll research and compile a targeted lead list of enterprise SaaS companies based on your ICP criteria."

  const userMessage: models.IMessage = {
    id: crypto.randomUUID(),
    conversation_id: conversationId,
    organization_id: organizationId,
    parent_message_id: null,
    role: "user",
    author_id: null,
    content: [{ type: "text", text: userText }],
    text_content: userText,
    status: "complete",
    error: null,
    model: null,
    finish_reason: null,
    prompt_tokens: null,
    completion_tokens: null,
    total_tokens: 0,
    latency_ms: null,
    metadata: {},
    created_at: new Date(now - 60_000).toISOString(),
    updated_at: new Date(now - 60_000).toISOString(),
    deleted_at: null,
  }

  const assistantMessage: models.IMessage = {
    id: crypto.randomUUID(),
    conversation_id: conversationId,
    organization_id: organizationId,
    parent_message_id: userMessage.id,
    role: "assistant",
    author_id: null,
    content: [{ type: "text", text: assistantText }],
    text_content: assistantText,
    status: "complete",
    error: null,
    model: "claude-sonnet-4-5",
    finish_reason: "stop",
    prompt_tokens: null,
    completion_tokens: null,
    total_tokens: 0,
    latency_ms: null,
    metadata: {},
    created_at: new Date(now - 30_000).toISOString(),
    updated_at: new Date(now - 30_000).toISOString(),
    deleted_at: null,
  }

  return [userMessage, assistantMessage]
}

function titleFromPrompt(prompt: string | null): string {
  if (!prompt?.trim()) return "Lead List For PLG Customers"
  const trimmed = prompt.trim()
  return trimmed.length > 48 ? `${trimmed.slice(0, 48)}…` : trimmed
}

export default async function ChatConversationPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ q?: string }>
}) {
  const { id } = await params
  const { q } = await searchParams
  const organizationId = "org-demo"
  const messages = buildDemoMessages(id, organizationId, q ?? null)

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <ChatConversation
        conversationId={id}
        organizationId={organizationId}
        title={titleFromPrompt(q ?? null)}
        initialMessages={messages}
      />
    </div>
  )
}
