<wizard-report>
# PostHog post-wizard report

The wizard has completed a deep integration of PostHog analytics into Mirenta. Client-side tracking was initialized via `instrumentation-client.ts` (Next.js 15.3+ pattern) with a reverse proxy configured in `next.config.ts` to route PostHog traffic through `/ingest`, reducing ad-blocker interference. A server-side PostHog client was created at `lib/posthog-server.ts` using `posthog-node`. Ten business-critical events are now tracked across both client and server: the full signup and onboarding funnel, ad creation, AI assistant engagement, and ad save actions. Server-side auth actions also call `posthog.identify()` to link events to known users by their Supabase user ID.

| Event | Description | File |
|---|---|---|
| `sign_up_cta_clicked` | User clicks the Sign Up CTA on the landing page hero | `components/landing/landing-hero.tsx` |
| `user_signed_up` | Successful account creation via Supabase | `lib/auth.ts` |
| `user_signed_in` | Successful sign-in via Supabase | `lib/auth.ts` |
| `password_reset_requested` | User requests a password reset email | `lib/auth.ts` |
| `onboarding_completed` | User completes the onboarding flow | `lib/auth.ts` |
| `ad_created` | New draft ad created | `lib/actions/ads.ts` |
| `chat_message_sent` | User sends a message to the AI assistant | `components/agent/editor-page-client.tsx` |
| `ai_updates_confirmed` | User accepts AI-proposed ad changes | `components/agent/editor-page-client.tsx` |
| `ad_saved_manually` | User clicks Save to persist ad edits | `components/agent/ad-editor-form.tsx` |
| `ai_image_generated` | AI successfully generates an image for an ad | `app/api/chat/route.ts` |

## Next steps

We've built some insights and a dashboard for you to keep an eye on user behavior, based on the events we just instrumented:

- [Analytics basics dashboard](/dashboard/1638432)
- [Signup & Onboarding Conversion Funnel](/insights/rPN0e9IY)
- [New Signups Over Time](/insights/uQFeWiew)
- [Ad Editor Engagement](/insights/JWeIQ9FT)
- [Ad Creation Over Time](/insights/kc10MzZA)
- [Ad Editor Activation Funnel](/insights/jAYCiY8J)

### Agent skill

We've left an agent skill folder in your project. You can use this context for further agent development when using Claude Code. This will help ensure the model provides the most up-to-date approaches for integrating PostHog.

</wizard-report>
