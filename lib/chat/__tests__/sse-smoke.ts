import assert from "node:assert/strict"
import { applyChatSseEvent, type ChatSseState } from "../apply-sse-event"
import { parseChatSseData, readChatSseStream } from "../sse"

function baseMessage(
  overrides: Partial<models.IMessage> & Pick<models.IMessage, "id" | "role">
): models.IMessage {
  const now = new Date().toISOString()
  return {
    conversation_id: "c1",
    organization_id: "o1",
    parent_message_id: null,
    author_id: null,
    content: [],
    text_content: null,
    status: "complete",
    error: null,
    model: null,
    finish_reason: null,
    prompt_tokens: null,
    completion_tokens: null,
    total_tokens: 0,
    latency_ms: null,
    metadata: {},
    created_at: now,
    updated_at: now,
    deleted_at: null,
    ...overrides,
  }
}

function baseState(): ChatSseState {
  return {
    conversation: {
      id: "c1",
      organization_id: "o1",
      user_id: "u1",
      title: "",
      title_is_auto: true,
      model: "gpt",
      system_prompt: null,
      temperature: 0,
      max_output_tokens: null,
      visibility: "private",
      share_token: null,
      current_leaf_message_id: null,
      is_pinned: false,
      is_archived: false,
      message_count: 0,
      last_message_at: null,
      metadata: {},
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      deleted_at: null,
    },
    messages: [],
    error: null,
    finished: false,
    assistantMessageId: null,
  }
}

async function main() {
  const user = baseMessage({
    id: "m-user",
    role: "user",
    content: [{ type: "text", text: "hi" }],
    text_content: "hi",
  })
  const assistant = baseMessage({
    id: "m-asst",
    role: "assistant",
    parent_message_id: "m-user",
    status: "streaming",
    content: [],
    text_content: "",
  })

  assert.equal(parseChatSseData("not-json"), null)
  assert.deepEqual(
    parseChatSseData(
      JSON.stringify({ type: "token", text: "a", message_id: "m-asst" })
    ),
    {
      type: "token",
      text: "a",
      message_id: "m-asst",
    }
  )

  let state = baseState()
  state = applyChatSseEvent(state, { type: "user_message", message: user }, {
    optimisticUserId: "optimistic-1",
  })
  assert.equal(state.messages.length, 1)
  assert.equal(state.conversation.current_leaf_message_id, "m-user")

  state = applyChatSseEvent(state, {
    type: "assistant_message",
    message: assistant,
  })
  state = applyChatSseEvent(state, {
    type: "token",
    text: "Hello",
    message_id: "m-asst",
  })
  state = applyChatSseEvent(state, {
    type: "token",
    text: "!",
    message_id: "m-asst",
  })
  assert.equal(
    state.messages.find((m) => m.id === "m-asst")?.text_content,
    "Hello!"
  )

  state = applyChatSseEvent(state, { type: "done", message_id: "m-asst" })
  assert.equal(state.finished, true)
  assert.equal(
    state.messages.find((m) => m.id === "m-asst")?.status,
    "complete"
  )

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder()
      controller.enqueue(
        encoder.encode(
          `data: ${JSON.stringify({ type: "title", title: "Greeting" })}\n\n`
        )
      )
      controller.close()
    },
  })

  const events = []
  for await (const event of readChatSseStream(stream)) {
    events.push(event)
  }
  assert.deepEqual(events, [{ type: "title", title: "Greeting" }])

  console.log("sse tests passed")
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
