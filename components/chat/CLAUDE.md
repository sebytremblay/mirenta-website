# components/chat/

Chat surface for the org dashboard. Reads go through Server Components + `lib/api/{conversations,messages}.ts`; writes go through `lib/chat/actions.ts`. Streaming tokens arrive via Supabase Realtime on `messages` / `conversations` — not via an HTTP stream from the Mirenta API.

Conversation list browsing lives in the persistent icon rail (`AppSidebar` DropdownMenu flyouts), not in a chat-specific history column.

- **`chat-welcome.tsx`** — empty `/chat` state. Composer calls `startChatAction` (create conversation + first message), then navigates to `/chat/[id]`.
- **`chat-conversation.tsx`** — live thread. Keeps the full message tree in state, derives the transcript with `buildTranscript`, sends follow-ups via `sendMessageAction`, cancels with `cancelMessageAction`, and upserts Realtime `postgres_changes` for the open conversation. Opening a created-resource Attachment (or a newly created one mid-session) loads `LibraryResourceView` at `size="half"` beside the chat.
- **`chat-thread.tsx`** — presentational scroller/bubbles for transcript items (user + assistant answers). Assistant bubbles render `AgentSteps` from preceding `tool_call` / `tool_result` tree nodes, plus created list/doc attachment cards from completed create_* steps.
- **`agent-steps.tsx`** — live tool-round timeline (running / done / error) shown above the answer body while the agent works.
- **`created-resource-attachment.tsx`** — shadcn `Attachment` chips; `onOpen` opens the chat side panel (not a full `/library` navigation).
- **`chat-composer.tsx`** — shared input. Calls `onSubmit` with the trimmed message; shows a stop button while `isStreaming`.

Helpers: `lib/chat/active-path.ts` (`activePath`, `buildTranscript`, `displayMessages`, `messageText`, `isInFlight`, `toolStepLabel`); `lib/chat/created-resources.ts` (`createdResourcesFromSteps` — create_* cards from completed agent steps).
