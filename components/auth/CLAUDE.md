# components/auth/

- **`form-message.tsx`**'s `Message` type is a discriminated union (`success` | `error` | `message`, exactly one key). It's populated via `encodedRedirect(type, path, message)` (`lib/utils.ts`), which appends `?error=`/`?success=` query params on redirect; each auth page reads it back out of `searchParams` and passes it straight into `<FormMessage>`.
- Social sign-in (Google) isn't implemented — `sign-in/` and `sign-up/` are email/password only. If it gets added later, `sign-in/page.tsx` and `sign-up/page.tsx` are where the button goes.
