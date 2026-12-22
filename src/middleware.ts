import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getPublicEnv, isSupabaseConfigured } from "@/lib/env";
import { isEmailAllowed } from "@/lib/auth/allowlist";

const PUBLIC_PATHS = new Set([
  "/login",
  "/auth/callback",
  "/api/health",
  "/manifest.webmanifest",
  "/sw.js",
  "/offline.html",
]);

function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.has(pathname);
}

function getMiddlewareAllowlist(): string[] {
  const raw = process.env.ALLOWED_USER_EMAILS ?? "";
  return raw
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (!isSupabaseConfigured()) {
    // In production, fail closed if Supabase is not configured.
    if (process.env.NODE_ENV === "production" && !isPublicPath(pathname)) {
      return NextResponse.redirect(new URL("/login?error=unconfigured", request.url));
    }
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });
  const { supabaseUrl, supabasePublishableKey } = getPublicEnv();

  const supabase = createServerClient(supabaseUrl, supabasePublishableKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const allowlist = getMiddlewareAllowlist();
  const authorized = Boolean(user && isEmailAllowed(user.email, allowlist));

  if (!authorized && !isPublicPath(pathname)) {
    const loginUrl = new URL("/login", request.url);
    if (user && !isEmailAllowed(user.email, allowlist)) {
      loginUrl.searchParams.set("error", "unauthorized");
    }
    return NextResponse.redirect(loginUrl);
  }

  if (authorized && pathname === "/login") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest\\.webmanifest|sw\\.js|offline\\.html|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
