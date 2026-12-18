"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { isEmailAllowed } from "@/lib/auth/allowlist";
import { isSupabaseConfigured } from "@/lib/env";
import { getAllowedEmails } from "@/lib/env.server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const signInSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export interface AuthFormState {
  error?: string;
}

/**
 * Signs in an existing private account using email and password.
 * Public registration is intentionally disabled.
 */
export async function signInAction(
  _prevState: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (!isSupabaseConfigured()) {
    return {
      error:
        "Supabase environment variables are not configured yet. Add them to .env.local to sign in.",
    };
  }

  const parsed = signInSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Invalid credentials.",
    };
  }

  const allowlist = getAllowedEmails();
  if (!isEmailAllowed(parsed.data.email, allowlist)) {
    return {
      error: "This account is not permitted for private access.",
    };
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });

  if (error) {
    return {
      error: "Invalid email or password.",
    };
  }

  redirect("/");
}

/**
 * Signs out the current user and clears session cookies.
 */
export async function signOutAction(): Promise<void> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  redirect("/login");
}
