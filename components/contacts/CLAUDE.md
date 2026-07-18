# components/contacts/

Call chains for each component, so you don't have to re-derive them:

- **`contacts-table.tsx`** — takes `contacts: models.IContact[] | null` (from `listContacts` in `lib/api/contacts.ts`). Renders rows linking to `/contacts/[id]`; uses `getContactDisplayName` (`lib/contacts/format.ts`) and `formatContactStatus` (`lib/contacts/status.ts`).
- **`contact-header.tsx`** — takes `contact: models.IContact` + a display `name`. Uses `isContactOptedOut`/`formatContactStatus` from `lib/contacts/status.ts`.
- **`contact-details-card.tsx`** — takes `contact: models.IContact`. Uses `formatDate` (`lib/utils.ts`) and `formatContactStatus`.
- **`contact-timeline.tsx`** — takes `entries: models.ITimelineEntry[]` (from `getContactTimeline` in `lib/api/contacts.ts`), sorts by `occurred_at` ascending client-side. Uses `lib/contacts/timeline.ts` helpers (`formatMessageTime`, `formatTimelineKind`, `timelineEntryDetail`, `timelineEntryTranscript`) to parse the timeline entry's freeform `data` blob and any transcript, then renders messages via `components/shared/message.tsx`.
- **`new-contact-dialog.tsx`** — `"use client"`; calls `createContactAction` (`lib/contacts/actions.ts`) from a raw `<form action={...}>`, then `router.refresh()`. Its dropdown also opens `upload-csv-dialog.tsx`.
- **`upload-csv-dialog.tsx`** — `"use client"`; parses CSV client-side with a hand-rolled `parseCsv` (naive comma split, no real quoted-comma escaping), lets the user map columns, then calls `createContactsFromCsvAction` (`lib/contacts/actions.ts`) with a plain array of row objects (not `FormData`).

Gotcha: both contact-creation actions split a single `name` field on the first space into `first_name`/`last_name` — there's no dedicated last-name input in the individual-contact form.
