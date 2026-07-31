# components/chat/

Chat surface for the org dashboard. Reads go through Server Components + `lib/api/{conversations,messages}.ts`. Conversation create / cancel / analytics go through `lib/chat/actions.ts`. **Token delivery is SSE** — `POST /api/conversations/{id}/messages` (same-origin proxy) streams events from the Mirenta API.

The chat route layout wraps pages in **`ChatSessionProvider`** (`chat-session.tsx`). That provider owns the live message tree + SSE abort controller so `/chat` → `/chat/[id]` navigation does not tear down an in-flight first turn (no `sessionStorage` handoff).

Conversation list browsing lives in the persistent icon rail (`AppSidebar` DropdownMenu flyouts), not in a chat-specific history column.

- **`chat-session.tsx`** — layout client provider. `startNewChat` creates a conversation, starts SSE, then `router.replace`s to the thread. `openConversation` hydrates from RSC props without clobbering a live stream for the same id. `sendMessage` / cancel helpers update the shared session. Also owns the **resume poll** (`refreshConversationAction` every 3s while a hydrated leaf is still in flight and no local stream owns it) and marks in-flight rows `cancelled` on stop so partial text survives.
- **`chat-welcome.tsx`** — empty `/chat` state. Composer calls `startNewChat` from the session provider.
- **`chat-conversation.tsx`** — thread UI bound to the session for the open conversation id. Side panel opens created list/doc attachments via `loadLibraryResourceAction`, and re-fetches the open list when `append_list_item` / `update_list_item` complete.
- **`chat-thread.tsx`** — presentational scroller/bubbles for the active path (user + assistant text; tool nodes are filtered out upstream). Errors and cancellations render **in the bubble**, never as a toast, and a cancelled turn keeps whatever text streamed before the stop.
- **`agent-plan.tsx`** — the agent's `write_todos` checklist. This is the main affordance for long turns: it makes an open-ended wait bounded. Collapses to one line once every item is done.
- **`agent-steps.tsx`** / **`created-resource-attachment.tsx`** — tool timeline + library attachment chips. The timeline shows an elapsed-time hint on steps running longer than 8s (a `task` delegation goes silent for tens of seconds) and collapses to `Used N tools · 42s` — from the row's `latency_ms` — once the turn ends. Tool arguments/outputs are truncated before rendering.
- **`chat-composer.tsx`** — shared input. Calls `onSubmit` with the trimmed message; shows a stop button while `isStreaming`, which flips optimistically to a spinner via `isStopping` while the cancel round-trips.

Helpers: `lib/chat/active-path.ts` (`buildTranscript`, `messageText`, `isInFlight`), `lib/chat/sse.ts` + `apply-sse-event.ts` + `stream-message.ts` (SSE parse / fold / fetch).
