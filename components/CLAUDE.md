# components/

Router for `components/`. See `mirenta-website/AGENTS.md` for shared conventions (Server Components by default, shadcn CLI rule, dark mode forced off in `theme-provider.tsx`).

- **`auth/`** — see leaf `CLAUDE.md`; `or-divider.tsx` is currently dead code.
- **`chat/`** — conversation UI (composer, thread, welcome). Writes via `lib/chat/actions.ts` + SSE stream proxy; tokens via `text/event-stream` (not Supabase Realtime). Chat/list/doc browsing is in `shared/app-sidebar.tsx` flyouts.
- **`file-viewer/`** — in-app file viewer shell + toolbar.
- **`library/`** — library index table + reusable `LibraryResourceView` (`size="full" | "half"`) for list/knowledge detail. Half-size is used in the chat side-by-side panel.
- **`landing/`**, **`shared/`** — component names are self-explanatory; nothing beyond what `AGENTS.md` already covers.
- **`ui/`** — see leaf `CLAUDE.md`; generated shadcn/radix primitives, never hand-edited.

Product mutations from client components call `lib/<feature>/actions.ts` (Server Actions), which in turn call `lib/api/*`. Don't `fetch` the Mirenta API from the browser — except chat token streaming, which goes through the same-origin SSE proxy at `app/api/conversations/[id]/messages/route.ts` (cookies → Bearer → Mirenta API stream).
