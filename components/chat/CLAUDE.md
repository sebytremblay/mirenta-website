# components/chat/

Chat surface for the org dashboard. Reads go through Server Components + `lib/api/{conversations,messages}.ts`. Conversation create / cancel / analytics go through `lib/chat/actions.ts`. **Token delivery is SSE** — `POST /api/conversations/{id}/messages` (same-origin proxy) streams events from the Mirenta API.

The chat route layout wraps pages in **`ChatSessionProvider`** (`chat-session.tsx`). That provider owns the live message tree + SSE abort controller so `/chat` → `/chat/[id]` navigation does not tear down an in-flight first turn (no `sessionStorage` handoff).

Conversation list browsing lives in the persistent icon rail (`AppSidebar` DropdownMenu flyouts), not in a chat-specific history column.

- **`chat-session.tsx`** — layout client provider. `startNewChat` creates a conversation, starts SSE, then `router.replace`s to the thread. `openConversation` hydrates from RSC props without clobbering a live stream for the same id. `sendMessage` / cancel helpers update the shared session.
- **`chat-welcome.tsx`** — empty `/chat` state. Composer calls `startNewChat` from the session provider.
- **`chat-conversation.tsx`** — thread UI bound to the session for the open conversation id. Side panel opens created list/doc attachments via `loadLibraryResourceAction`, and re-fetches the open list when `append_list_item` / `update_list_item` complete.
- **`chat-thread.tsx`** — presentational scroller/bubbles for the active path (user + assistant text; tool nodes are filtered out upstream).
- **`agent-steps.tsx`** / **`created-resource-attachment.tsx`** — tool timeline + library attachment chips.
- **`chat-composer.tsx`** — shared input. Calls `onSubmit` with the trimmed message; shows a stop button while `isStreaming`.

Helpers: `lib/chat/active-path.ts` (`buildTranscript`, `messageText`, `isInFlight`), `lib/chat/sse.ts` + `apply-sse-event.ts` + `stream-message.ts` (SSE parse / fold / fetch).
