import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { signOutAction } from "@/features/auth/actions";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";

export default async function AuthenticatedAppLayout({
  children,
}: {
  children: ReactNode;
}) {
  const supabaseConfigured = isSupabaseConfigured();

  if (supabaseConfigured) {
    const { user } = await requireAuthenticatedUser();
    return (
      <AppShell
        authEnabled
        userEmail={user.email ?? null}
        signOutAction={signOutAction}
      >
        {children}
      </AppShell>
    );
  }

  return <AppShell>{children}</AppShell>;
}
