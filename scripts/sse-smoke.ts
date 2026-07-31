import assert from "node:assert/strict"
import { applyChatSseEvent, type ChatSseState } from "@/lib/chat/apply-sse-event"
import { parseChatSseData, readChatSseStream } from "@/lib/chat/sse"
import {
  buildTranscript,
  toolStepDetail,
  toolStepKind,
  toolStepLabel,
  visibleSteps,
} from "@/lib/chat/active-path"
import { planFromToolCalls } from "@/lib/chat/plan"
import { formatApiErrorDetail, formatDuration } from "@/lib/utils"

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

  // sse-starlette (the FastAPI backend) defaults to "\r\n" line/frame
  // separators — make sure the reader doesn't drop those events.
  const crlfStream = new ReadableStream<Uint8Array>({
    start(controller) {
      const encoder = new TextEncoder()
      const payloadA = JSON.stringify({ type: "token", text: "a", message_id: "m-asst" })
      const payloadB = JSON.stringify({ type: "token", text: "b", message_id: "m-asst" })
      controller.enqueue(encoder.encode(`data: ${payloadA}\r\n\r\n`))
      // Split across two chunks to also exercise the cross-chunk buffer path.
      controller.enqueue(encoder.encode(`data: ${payloadB}\r`))
      controller.enqueue(encoder.encode(`\n\r\n`))
      controller.close()
    },
  })
  const crlfEvents = []
  for await (const event of readChatSseStream(crlfStream)) {
    crlfEvents.push(event)
  }
  assert.deepEqual(crlfEvents, [
    { type: "token", text: "a", message_id: "m-asst" },
    { type: "token", text: "b", message_id: "m-asst" },
  ])

  // Two identical tool calls without a tool_call_id in the same round must
  // become two separate steps, not collapse into one.
  const duplicateCallsMessage = baseMessage({
    id: "m-tools",
    role: "assistant",
    parent_message_id: "m-user",
    status: "complete",
    content: [
      { type: "tool_call", tool_call_id: null, name: "web_search", arguments: { q: "a" } },
      { type: "tool_call", tool_call_id: null, name: "web_search", arguments: { q: "b" } },
    ],
  })
  const answerMessage = baseMessage({
    id: "m-answer",
    role: "assistant",
    parent_message_id: "m-tools",
    status: "complete",
    content: [{ type: "text", text: "done" }],
    text_content: "done",
  })
  const transcript = buildTranscript(
    [user, duplicateCallsMessage, answerMessage],
    "m-answer"
  )
  const answerItem = transcript.find((item) => item.type === "assistant")
  assert.equal(answerItem?.type === "assistant" && answerItem.steps.length, 2)

  // ── Deep-agent tool set ───────────────────────────────────────────────
  // The eight scratchpad/delegation tools must not fall through to the
  // humanized-name fallback, which would render "Write File" at the user.
  assert.equal(toolStepKind("write_file"), "scratchpad")
  assert.equal(toolStepKind("grep"), "scratchpad")
  assert.equal(toolStepKind("task"), "delegation")
  assert.equal(toolStepKind("write_todos"), "plan")
  assert.equal(toolStepKind("web_search"), "tool")
  assert.equal(toolStepLabel("write_file", false), "Working…")
  assert.equal(toolStepLabel("task", true), "Finished research")

  // Labels come from the arguments, not the tool name — and a scratchpad
  // call's arguments (a whole file body) never reach the UI.
  assert.equal(
    toolStepDetail("task", { description: "Research Acme's funding history" }),
    "Research Acme's funding history"
  )
  assert.equal(toolStepDetail("web_search", { query: "acme funding" }), "acme funding")
  assert.equal(
    toolStepDetail("write_file", { file_path: "notes.md", content: "x".repeat(50_000) }),
    null
  )
  assert.equal(
    toolStepDetail("task", { description: "a".repeat(500) })?.length,
    140
  )

  // A run of scratchpad calls collapses into one chip; write_todos never
  // renders as a step (it renders as the plan checklist).
  const scratchpadTurn = baseMessage({
    id: "m-scratch",
    role: "assistant",
    parent_message_id: "m-user",
    status: "complete",
    content: [
      { type: "tool_call", tool_call_id: "t1", name: "write_todos", arguments: { todos: [] } },
      { type: "tool_call", tool_call_id: "t2", name: "write_file", arguments: { content: "a" } },
      { type: "tool_call", tool_call_id: "t3", name: "read_file", arguments: {} },
      { type: "tool_call", tool_call_id: "t4", name: "web_search", arguments: { query: "q" } },
    ],
  })
  const scratchpadAnswer = baseMessage({
    id: "m-scratch-answer",
    role: "assistant",
    parent_message_id: "m-scratch",
    status: "complete",
    latency_ms: 42_000,
    content: [{ type: "text", text: "ok" }],
    text_content: "ok",
  })
  const scratchpadTranscript = buildTranscript(
    [user, scratchpadTurn, scratchpadAnswer],
    "m-scratch-answer"
  )
  const scratchpadItem = scratchpadTranscript.find(
    (item) => item.type === "assistant"
  )
  assert.ok(scratchpadItem?.type === "assistant")
  assert.equal(scratchpadItem.steps.length, 4)
  const rendered = visibleSteps(scratchpadItem.steps)
  assert.deepEqual(
    rendered.map((step) => step.name),
    ["write_file", "web_search"]
  )
  assert.equal(rendered[0].arguments, undefined)

  // The plan comes off the last write_todos call in the turn.
  assert.deepEqual(
    planFromToolCalls([
      { name: "write_todos", arguments: { todos: [{ content: "old", status: "pending" }] } },
      {
        name: "write_todos",
        arguments: {
          todos: [
            { content: "Find the org", status: "completed" },
            { content: "Draft outreach", status: "in-progress" },
            { content: "Send", status: "pending" },
          ],
        },
      },
    ]),
    [
      { content: "Find the org", status: "completed" },
      { content: "Draft outreach", status: "in_progress" },
      { content: "Send", status: "pending" },
    ]
  )
  // Arguments can arrive as a JSON string rather than an object.
  assert.equal(
    planFromToolCalls([
      { name: "write_todos", arguments: JSON.stringify({ todos: ["Step one"] }) },
    ]).length,
    1
  )
  assert.deepEqual(planFromToolCalls([{ name: "web_search", arguments: {} }]), [])

  // latency_ms drives the collapsed turn summary.
  assert.equal(formatDuration(42_000), "42s")
  assert.equal(formatDuration(72_000), "1m 12s")
  assert.equal(formatDuration(null), null)

  // Cancelling keeps the partial answer on screen.
  const cancelled = baseMessage({
    id: "m-cancelled",
    role: "assistant",
    parent_message_id: "m-user",
    status: "cancelled",
    content: [{ type: "text", text: "partial" }],
    text_content: "partial",
  })
  let cancelState = baseState()
  cancelState = applyChatSseEvent(cancelState, {
    type: "cancelled",
    message_id: "m-cancelled",
    message: cancelled,
  })
  assert.equal(
    cancelState.messages.find((m) => m.id === "m-cancelled")?.text_content,
    "partial"
  )

  // FastAPI validation errors send `detail` as an array of {msg} objects.
  assert.equal(
    formatApiErrorDetail({ detail: [{ msg: "field required" }] }),
    "field required"
  )
  assert.equal(formatApiErrorDetail({ detail: "Not found" }), "Not found")
  assert.equal(formatApiErrorDetail({}), null)

  console.log("sse tests passed")
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
