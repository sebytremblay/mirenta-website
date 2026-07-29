# components/library/

Library index + resource detail views. Detail content is always wrapped by `FileViewer`.

- **`library-table.tsx`** — index table for `/library` (lists + docs).
- **`library-resource-view.tsx`** — reusable dispatcher for a loaded list or knowledge article. Accepts `size="full" | "half"` and optional `onClose`. Use full on `/library/[id]`; half in chat side-by-side.
- **`list-detail-view.tsx`** / **`knowledge-article-view.tsx`** — presentational detail bodies. Prefer importing `LibraryResourceView` when placing a viewer.

Data loading lives in `lib/library/resource.ts` (Server Components) and `lib/library/actions.ts` (`loadLibraryResourceAction` for client-opened panels).
