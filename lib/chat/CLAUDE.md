# lib/chat/

Server Actions + message-tree helpers + SSE client for the `/chat` UI.

- **`actions.ts`** — `startChatAction` (create empty conversation), `trackMessageSentAction`, `revalidateChatAction`, `cancelMessageAction`, `refreshConversationAction`. Auth via `requireAccessToken`; PostHog is `identify` → `capture` → `await shutdown()`. Returns `{ error, … }` — never redirects (the client navigates after `startChatAction`). User turns are **not** posted from Server Actions — they stream over SSE. `refreshConversationAction` is a read (like `lib/library/actions.ts`), used by the resume poll below.
- **`stream-message.ts`** — browser `fetch` to the same-origin SSE proxy; folds events into chat state. Aborts resolve cleanly (no throw).
- **`sse.ts` / `apply-sse-event.ts`** — parse `data: {json}` frames and apply `user_message` / `assistant_message` / `token` / tool / `done` / `title` / `cancelled` / `error`. The wire contract is unchanged by the deep-agent backend — only the *tool names* inside those frames grew.
- **`active-path.ts`** — mirrors backend `app.utils.messages.active_path`: walk `parent_message_id` from `current_leaf_message_id`, plus `buildTranscript` (user + assistant bubbles with tool steps and the turn's plan). Also owns tool presentation:
  - `toolStepKind(name)` — `"tool"` / `"scratchpad"` / `"plan"` / `"delegation"`.
  - **Scratchpad tools** (`write_file`, `read_file`, `edit_file`, `delete`, `ls`, `glob`, `grep`) are turn-scoped graph state, not documents the user can open. They render as one generic "Working…" chip and their **arguments are never previewed** — a `write_file` call carries the whole file body.
  - `toolStepDetail(name, args)` — labels come from the arguments (`task.description`, `web_search.query`, …), not the tool name, and are truncated.
  - `visibleSteps(steps)` — drops `write_todos` (rendered as the plan) and collapses runs of scratchpad calls.
- **`plan.ts`** — parses the `write_todos` checklist out of `assistant_tool_calls`. There is no plan SSE event; the last call in a turn wins.
- **`created-resources.ts`** — Attachment cards from completed `create_list` / `create_knowledge` steps.
- **`library-mutations.ts`** — Detects completed `append_list_item` / `update_list_item` steps so the chat half-panel can refetch the open list.

## Long-turn behaviour

Deep-agent turns run for tens of seconds and produce many more assistant/tool rows than the old graph did. Three consequences are handled here rather than in the backend:

- **Silence during `task`.** A delegation emits `assistant_tool_calls`, then nothing until `tool_results` — the "thinking" affordance is driven by turn state and step timing, never by token arrival. `app/api/conversations/[id]/messages/route.ts` sets `maxDuration` for the same reason.
- **Resume on reload.** `ChatSessionProvider` polls `refreshConversationAction` every 3s (10 min ceiling) when a hydrated leaf is still `pending`/`streaming` and no local stream owns it. There is no stream re-attach: the SSE generator lives in whichever API worker took the POST.
- **Cancel keeps partial text.** `cancelStream` marks in-flight assistant rows `cancelled` locally instead of leaving them `streaming`, matching what the API persists.

There's no Jest/Vitest in this repo — `npm run smoke` (`scripts/sse-smoke.ts`) is a plain Node/`tsx` script with `node:assert` checks against `sse.ts` / `apply-sse-event.ts`. Extend that script for new SSE-folding logic rather than adding a `__tests__` folder that implies test-runner infra this repo doesn't have.
