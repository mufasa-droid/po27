import "server-only";
import { redirect } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { isSupabaseConfigured } from "@/lib/env";
import { getAllowedEmails } from "@/lib/env.server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isEmailAllowed } from "./allowlist";

export interface AuthenticatedContext {
  user: User;
}

/**
 * Returns the authenticated and allowlisted user, or null when unauthenticated
 * or when Supabase is not yet configured.
 */
export async function getAuthenticatedUser(): Promise<User | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const allowlist = getAllowedEmails();
  if (!isEmailAllowed(user.email, allowlist)) {
    return null;
  }

  return user;
}

/**
 * Enforces server-side authentication for protected Server Components and actions.
 */
export async function requireAuthenticatedUser(): Promise<AuthenticatedContext> {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }
  return { user };
}
