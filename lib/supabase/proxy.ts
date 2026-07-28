import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  // Refresh session — do not add logic between createServerClient and getUser
  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { pathname } = request.nextUrl
  const isAuthRoute = ["/sign-in", "/sign-up", "/forgot-password"].includes(pathname)
  const isOnboarding = pathname.startsWith("/onboarding")
  const isProtected =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/chat") ||
    pathname.startsWith("/lists") ||
    pathname.startsWith("/knowledge") ||
    pathname.startsWith("/automations") ||
    pathname.startsWith("/settings") ||
    pathname.startsWith("/contacts")
  const isPublic = pathname === "/" || pathname.startsWith("/auth") || pathname.startsWith("/privacy-policy") || pathname.startsWith("/terms-and-conditions") || pathname.startsWith("/changelog")

  // Not signed in — protect onboarding and dashboard routes
  if (!user) {
    if (isOnboarding || isProtected) {
      const url = request.nextUrl.clone()
      url.pathname = "/sign-in"
      return NextResponse.redirect(url)
    }
    return supabaseResponse
  }

  // Signed in — check onboarding status from user metadata (no extra DB query)
  const onboarded = user.user_metadata?.onboarding_completed === true

  if (!onboarded && !isOnboarding && !isPublic) {
    const url = request.nextUrl.clone()
    url.pathname = "/onboarding/name"
    return NextResponse.redirect(url)
  }

  if (onboarded && (isAuthRoute || isOnboarding)) {
    const url = request.nextUrl.clone()
    url.pathname = "/chat"
    return NextResponse.redirect(url)
  }

  return supabaseResponse
}
