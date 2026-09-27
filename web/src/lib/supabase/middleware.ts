import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { STAFF_ROLES } from "@/lib/auth/staff-roles";

/**
 * Refreshes the Supabase session cookie on every request so Server
 * Components always see a valid (non-expired) session, and gates
 * `/app/*` (any session) and `/admin/*` (staff/reviewer/admin role
 * only) — the fix for `/admin` previously being open to anyone.
 */
export async function updateSession(request: NextRequest) {
  // /auth/callback is mid-handshake: it's exchanging a fresh PKCE code
  // for a session using a code-verifier cookie that was just written
  // client-side seconds ago. Running the generic getUser()-based
  // session refresh on this same request first — before the route
  // handler's own exchangeCodeForSession() runs — lets Supabase's
  // "no valid session yet, normalize auth cookies" cleanup clear that
  // verifier cookie (it shares the same sb-* prefix as session
  // cookies) out from under the exchange, which is why OAuth
  // consistently failed on the first attempt and worked on a retry
  // (a retry is a wholly fresh code + verifier pair). This route
  // doesn't need — and must not get — that logic run ahead of it.
  if (request.nextUrl.pathname.startsWith("/auth/callback")) {
    return NextResponse.next({ request });
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Anonymous visitors (every search-engine hit) carry no session cookie,
  // so there is nothing to refresh or verify. Skipping the Supabase round
  // trip for them keeps public pages fast and cacheable.
  const hasSessionCookie = request.cookies.getAll().some((c) => /^sb-.+-auth-token/.test(c.name));
  const {
    data: { user },
  } = hasSessionCookie ? await supabase.auth.getUser() : { data: { user: null } };

  const { pathname } = request.nextUrl;
  const isAppRoute = pathname.startsWith("/app");
  const isAdminRoute = pathname.startsWith("/admin");
  const isMfaRoute = pathname.startsWith("/mfa");

  // An already-signed-in user hitting the landing page or sign-in/up
  // forms (e.g. reopening the native app, which enters on /signin, or
  // a stale bookmark) should never see those forms at all — redirect
  // here, before any HTML renders, instead of letting the page paint
  // and then bouncing client-side (which is what caused the sign-up
  // link to visibly flash for a moment before landing on the dashboard).
  const isAuthPage = pathname === "/" || pathname.startsWith("/signin") || pathname.startsWith("/signup");
  if (isAuthPage && user) {
    return NextResponse.redirect(new URL("/app/dashboard", request.url));
  }

  if ((isAppRoute || isAdminRoute) && !user) {
    const signInUrl = new URL("/signin", request.url);
    signInUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(signInUrl);
  }

  if ((isAppRoute || isAdminRoute) && user && !isMfaRoute) {
    // A user who has enrolled a TOTP factor but hasn't challenged it
    // this session (aal1, next level aal2) must not reach any
    // authenticated page until they do.
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal && aal.nextLevel === "aal2" && aal.nextLevel !== aal.currentLevel) {
      return NextResponse.redirect(new URL("/mfa", request.url));
    }
  }

  if (isAdminRoute && user) {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    if (!profile || !STAFF_ROLES.has(profile.role)) {
      return NextResponse.redirect(new URL("/app/dashboard", request.url));
    }

    // MFA is mandatory for staff/reviewer/admin — a verified-role user
    // with no factor at all gets routed to enroll before entering.
    if (!isMfaRoute) {
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const hasVerifiedFactor = factors?.totp.some((f) => f.status === "verified");
      if (!hasVerifiedFactor) {
        return NextResponse.redirect(new URL("/mfa?enroll=required", request.url));
      }
    }
  }

  return supabaseResponse;
}
