# lib/chat/

Server Actions + message-tree helpers for the `/chat` UI.

- **`actions.ts`** — `startChatAction`, `sendMessageAction`, `cancelMessageAction`. Each authenticates via `requireAccessToken`, calls `lib/api/{conversations,messages}`, captures PostHog (`identify` → `capture` → `await shutdown()`), and `revalidatePath`s. Returns `{ error, … }` — never redirects (the client navigates after `startChatAction`).
- **`active-path.ts`** — mirrors backend `app.utils.messages.active_path`: walk `parent_message_id` from `current_leaf_message_id`, plus `displayMessages` (user + assistant bubbles; skip tool rows / tool-call-only assistants unless in-flight).
