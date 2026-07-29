# components/chat/

Chat surface for the org dashboard. Reads go through Server Components + `lib/api/{conversations,messages}.ts`. Conversation create / cancel / analytics go through `lib/chat/actions.ts`. **Token delivery is SSE** — `POST /api/conversations/{id}/messages` (same-origin proxy) streams events from the Mirenta API. There is no Supabase Realtime subscription on the chat thread.

Conversation list browsing lives in the persistent icon rail (`AppSidebar` DropdownMenu flyouts), not in a chat-specific history column.

- **`chat-welcome.tsx`** — empty `/chat` state. Composer calls `startChatAction` (create conversation only), stashes the first message in `sessionStorage`, then navigates to `/chat/[id]` where the thread streams it.
- **`chat-conversation.tsx`** — live thread. Keeps the full message tree in state, derives the transcript with `buildTranscript`, streams follow-ups via `streamChatMessage`, cancels with `cancelMessageAction`. Opening a created-resource Attachment (or a newly created one mid-session) loads `LibraryResourceView` at `size="half"` beside the chat.
- **`chat-thread.tsx`** — presentational scroller/bubbles for the active path (user + assistant text; tool nodes are filtered out upstream).
- **`chat-composer.tsx`** — shared input. Calls `onSubmit` with the trimmed message; shows a stop button while `isStreaming`.

Helpers: `lib/chat/active-path.ts` (`buildTranscript`, `messageText`, `isInFlight`), `lib/chat/sse.ts` + `apply-sse-event.ts` + `stream-message.ts` (SSE parse / fold / fetch).
