# components/auth/

- **`or-divider.tsx`** is not currently rendered anywhere — `sign-in/` and `sign-up/` pages have the Google OAuth button + `<OrDivider />` commented out. It's the divider to reuse if social sign-in gets re-enabled; otherwise there's nothing importing it.
- **`form-message.tsx`**'s `Message` type is a discriminated union (`success` | `error` | `message`, exactly one key). It's populated via `encodedRedirect(type, path, message)` (`lib/utils.ts`), which appends `?error=`/`?success=` query params on redirect; each auth page reads it back out of `searchParams` and passes it straight into `<FormMessage>`.
