# lib/chat/

Server Actions + message-tree helpers for the `/chat` UI.

- **`actions.ts`** — `startChatAction`, `sendMessageAction`, `cancelMessageAction`. Each authenticates via `requireAccessToken`, calls `lib/api/{conversations,messages}`, captures PostHog (`identify` → `capture` → `await shutdown()`), and `revalidatePath`s. Returns `{ error, … }` — never redirects (the client navigates after `startChatAction`).
- **`active-path.ts`** — mirrors backend `app.utils.messages.active_path`: walk `parent_message_id` from `current_leaf_message_id`. `buildTranscript` turns the path into user/assistant bubbles and attaches tool rounds (`tool_call` → step started, `tool_result` → step finished) as live agent steps on the following answer leaf. `displayMessages` is the message-only view of that transcript.
- **`created-resources.ts`** — `createdResourcesFromSteps` / `createdLibraryResourcesFromTranscript`: Attachment-ready cards when a completed agent step is `create_list` / `create_knowledge` with object `output.id` (string `output` = error → skip).
