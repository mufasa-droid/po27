"use server";

import { redirect } from "next/navigation";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { logEvent } from "@/lib/logging/logger";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function deleteAccountAction(
  _prev: { error?: string },
  formData: FormData,
): Promise<{ error?: string }> {
  const confirmation = String(formData.get("confirmation") ?? "").trim();
  if (confirmation !== "DELETE MY ACCOUNT") {
    return {
      error: 'Type "DELETE MY ACCOUNT" exactly to confirm deletion.',
    };
  }

  const { user } = await requireAuthenticatedUser();

  const admin = createSupabaseAdminClient();
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    logEvent("error", "account.delete_failed", {
      metadata: { userId: user.id },
    });
    return { error: "Unable to delete account. Please try again." };
  }

  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut().catch(() => {
    // User is already deleted; proceed to login redirect.
  });

  logEvent("info", "account.deleted", {
    metadata: { userId: user.id },
  });

  redirect("/login");
}
