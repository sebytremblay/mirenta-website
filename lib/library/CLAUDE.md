# lib/library/

Helpers for loading list / knowledge payloads into `LibraryResourceView`.

- **`resource.ts`** — `loadLibraryResource(accessToken, orgId, id, type?)` and shared payload/size types. Used by the `/library/[id]` Server Component.
- **`actions.ts`** — `loadLibraryResourceAction` for client UI that opens a resource panel without leaving the current page (chat side-by-side).
