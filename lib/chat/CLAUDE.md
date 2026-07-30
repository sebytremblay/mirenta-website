# lib/chat/

Server Actions + message-tree helpers + SSE client for the `/chat` UI.

- **`actions.ts`** — `startChatAction` (create empty conversation), `trackMessageSentAction`, `revalidateChatAction`, `cancelMessageAction`. Auth via `requireAccessToken`; PostHog is `identify` → `capture` → `await shutdown()`. Returns `{ error, … }` — never redirects (the client navigates after `startChatAction`). User turns are **not** posted from Server Actions — they stream over SSE.
- **`stream-message.ts`** — browser `fetch` to the same-origin SSE proxy; folds events into chat state. Aborts resolve cleanly (no throw).
- **`sse.ts` / `apply-sse-event.ts`** — parse `data: {json}` frames and apply `user_message` / `assistant_message` / `token` / tool / `done` / `title` / `cancelled` / `error`.
- **`active-path.ts`** — mirrors backend `app.utils.messages.active_path`: walk `parent_message_id` from `current_leaf_message_id`, plus `buildTranscript` (user + assistant bubbles with tool steps).
- **`created-resources.ts`** — Attachment cards from completed `create_list` / `create_knowledge` steps.
- **`library-mutations.ts`** — Detects completed `append_list_item` / `update_list_item` steps so the chat half-panel can refetch the open list.

There's no Jest/Vitest in this repo — `npm run smoke` (`scripts/sse-smoke.ts`) is a plain Node/`tsx` script with `node:assert` checks against `sse.ts` / `apply-sse-event.ts`. Extend that script for new SSE-folding logic rather than adding a `__tests__` folder that implies test-runner infra this repo doesn't have.
