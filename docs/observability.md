# Observability

This repo's only observability tool is **PostHog** — there's no separate backend logging system to document (that lives in whatever runs the outreach agent, outside this repo).

## Client-side

`instrumentation-client.ts` initializes `posthog-js` at app startup:

```ts
posthog.init(process.env.NEXT_PUBLIC_POSTHOG_KEY!, {
  api_host: "/ingest",
  ui_host: "https://us.posthog.com",
  ...
})
```

`api_host: "/ingest"` routes through the rewrite defined in `next.config.ts` (see [Configuration](./configuration.md)) rather than calling PostHog directly, so ad blockers don't strip the requests. Feature flags and surveys are explicitly disabled (`advanced_disable_feature_flags`, `disable_surveys`) — this app doesn't use either.

## Server-side

`lib/posthog-server.ts` exports `getPostHogClient()`, a `posthog-node` client configured with `flushAt: 1, flushInterval: 0` — i.e. it flushes immediately rather than batching, because Server Actions run in a serverless-style environment where nothing guarantees a process stays alive long enough for a batched flush. Every call site creates a client, captures, and calls `await posthog.shutdown()` before returning — follow that pattern for any new server-side event.

## Event taxonomy

All current events are emitted from `lib/auth/actions.ts`:

| Event | Emitted when |
| --- | --- |
| `user_signed_up` | After a successful `signUpAction` |
| `user_signed_in` | After a successful `signInAction` |
| `password_reset_requested` | After `forgotPasswordAction` sends a reset email |
| `onboarding_name_completed` | After step 1 of onboarding |
| `onboarding_company_completed` | After step 2 (whether creating a new org or updating an existing partial one) |
| `onboarding_website_completed` | After step 3 |
| `onboarding_completed` | After the final onboarding step |

If you add a new Server Action that should be tracked, follow the existing pattern: `getPostHogClient()` → `identify`/`capture` → `await shutdown()`.
