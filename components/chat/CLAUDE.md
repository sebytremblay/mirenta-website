# components/chat/

Chat surface for the org dashboard. Reads go through Server Components + `lib/api/{conversations,messages}.ts`; writes go through `lib/chat/actions.ts`. Streaming tokens arrive via Supabase Realtime on `messages` / `conversations` — not via an HTTP stream from the Mirenta API.

Conversation list browsing lives in the persistent icon rail (`AppSidebar` DropdownMenu flyouts), not in a chat-specific history column.

- **`chat-welcome.tsx`** — empty `/chat` state. Composer calls `startChatAction` (create conversation + first message), then navigates to `/chat/[id]`.
- **`chat-conversation.tsx`** — live thread. Keeps the full message tree in state, derives the visible path with `displayMessages`, sends follow-ups via `sendMessageAction`, cancels with `cancelMessageAction`, and upserts Realtime `postgres_changes` for the open conversation.
- **`chat-thread.tsx`** — presentational scroller/bubbles for the active path (user + assistant text; tool nodes are filtered out upstream).
- **`chat-composer.tsx`** — shared input. Calls `onSubmit` with the trimmed message; shows a stop button while `isStreaming`.

Helpers: `lib/chat/active-path.ts` (`activePath`, `displayMessages`, `messageText`, `isInFlight`).
