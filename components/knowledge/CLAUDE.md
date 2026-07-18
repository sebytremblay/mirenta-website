# components/knowledge/

Call chains for each component:

- **`knowledge-table.tsx`** — takes `entries: models.IKnowledge[] | null` (from `listKnowledge` in `lib/api/knowledge.ts`); links to `/knowledge/[id]`.
- **`edit-knowledge-form.tsx`** — takes `entry: models.IKnowledge`; calls `updateKnowledgeAction(entry.id, formData)` (`lib/knowledge/actions.ts`), then `router.refresh()` on success. No unsaved-changes guard when navigating away.
- **`new-article-dialog.tsx`** — calls `createKnowledgeAction` (`lib/knowledge/actions.ts`), which hardcodes `kind: "general"` on the created entry — there's no UI here to pick a different `models.IKnowledge` kind even though the type supports one.
