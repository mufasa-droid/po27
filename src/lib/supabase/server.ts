import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { getPublicEnv } from "@/lib/env";

/**
 * Creates an SSR Supabase client bound to the current request cookies.
 * Uses the publishable key + user session so Row Level Security is always enforced.
 */
export async function createSupabaseServerClient() {
  const { supabaseUrl, supabasePublishableKey } = getPublicEnv();
  const cookieStore = await cookies();

  return createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Ignore cookie writes from Server Components where headers are read-only;
          // middleware refreshes the session cookie on navigation.
        }
      },
    },
  });
}
