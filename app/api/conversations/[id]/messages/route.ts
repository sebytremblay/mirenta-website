import { createClient } from "@/lib/supabase/server"
import { apiUrl } from "@/lib/api/client"
import { formatApiErrorDetail } from "@/lib/utils"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * Turns are long. A research delegation (`task`) emits its tool call and then
 * nothing at all — no token frames — until the subagent returns, which can be
 * tens of seconds, so the default function timeout is not enough headroom.
 * The hosting plan's own ceiling still applies on top of this.
 */
export const maxDuration = 300

/**
 * Proxies POST /conversations/{id}/messages as text/event-stream.
 *
 * Chat turns stream over SSE (Bearer JWT). The API base URL stays server-only;
 * the browser talks to this same-origin Route Handler with cookie auth.
 */
export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: conversationId } = await context.params

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return Response.json({ detail: "Unauthorized" }, { status: 401 })
  }

  const {
    data: { session },
  } = await supabase.auth.getSession()
  const accessToken = session?.access_token
  if (!accessToken) {
    return Response.json({ detail: "Unauthorized" }, { status: 401 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return Response.json({ detail: "Invalid JSON body" }, { status: 400 })
  }

  let upstream: Response
  try {
    upstream = await fetch(
      apiUrl(`/conversations/${conversationId}/messages`),
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          Accept: "text/event-stream",
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
        cache: "no-store",
        // Client abort should cancel the upstream fetch.
        signal: request.signal,
      }
    )
  } catch (error) {
    // Browser navigated away / React remounted — not a server failure.
    if (request.signal.aborted) {
      return new Response(null, { status: 204 })
    }
    const message =
      error instanceof Error ? error.message : "Upstream chat request failed"
    return Response.json({ detail: message }, { status: 502 })
  }

  if (!upstream.ok || !upstream.body) {
    const text = await upstream.text().catch(() => "")
    let detail = text || `Request failed with status ${upstream.status}`
    try {
      const parsed = JSON.parse(text) as unknown
      const formatted = formatApiErrorDetail(parsed)
      if (formatted) detail = formatted
    } catch {
      /* keep text */
    }
    return Response.json({ detail }, { status: upstream.status || 502 })
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  })
}
