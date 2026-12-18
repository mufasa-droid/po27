"use client";

import { useActionState } from "react";
import { Lock } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { signInAction, type AuthFormState } from "./actions";

const initialState: AuthFormState = {};

export function LoginForm({
  supabaseConfigured,
  initialError,
}: {
  supabaseConfigured: boolean;
  initialError?: string;
}) {
  const [state, formAction, isPending] = useActionState(
    signInAction,
    initialState,
  );

  const errorMessage = state.error ?? initialError;

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between gap-2">
          <Badge tone="neutral" className="gap-1">
            <Lock className="h-3 w-3" aria-hidden="true" />
            Private Access
          </Badge>
        </div>
        <CardTitle className="mt-2 text-xl">Personal Growth OS</CardTitle>
        <CardDescription>
          Sign in to your private workspace. Public registration is disabled.
        </CardDescription>
      </CardHeader>

      <CardContent>
        {!supabaseConfigured ? (
          <div
            role="note"
            className="mb-4 rounded-[var(--radius-md)] border border-[var(--status-warning-border)] bg-[var(--status-warning-bg)] px-3.5 py-2.5 text-xs leading-relaxed text-[var(--status-warning-fg)]"
          >
            Supabase credentials are not configured in <code>.env.local</code>{" "}
            yet. Configure your project keys before signing in.
          </div>
        ) : null}

        {errorMessage ? (
          <div
            role="alert"
            className="mb-4 rounded-[var(--radius-md)] border border-[var(--status-danger-border)] bg-[var(--status-danger-bg)] px-3.5 py-2.5 text-xs text-[var(--status-danger-fg)]"
          >
            {errorMessage}
          </div>
        ) : null}

        <form action={formAction} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="email"
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              required
              disabled={!supabaseConfigured || isPending}
              placeholder="you@example.com"
              className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] disabled:opacity-60"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="password"
              className="block text-sm font-medium text-[var(--text-primary)]"
            >
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              disabled={!supabaseConfigured || isPending}
              className="w-full rounded-[var(--radius-md)] border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-2 text-sm text-[var(--text-primary)] disabled:opacity-60"
            />
          </div>

          <Button
            type="submit"
            disabled={!supabaseConfigured || isPending}
            className="w-full"
          >
            {isPending ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </CardContent>

      <CardFooter>
        <span>Accounts are provisioned privately via Supabase Auth.</span>
      </CardFooter>
    </Card>
  );
}
