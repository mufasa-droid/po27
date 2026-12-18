import { isSupabaseConfigured } from "@/lib/env";
import { LoginForm } from "@/features/auth/login-form";

const ERROR_MESSAGES: Record<string, string> = {
  unauthorized: "This account is not permitted for private access.",
  unconfigured: "Authentication service is not configured.",
  auth_callback_failed: "Unable to complete sign-in callback. Please try again.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const params = await searchParams;
  const supabaseConfigured = isSupabaseConfigured();
  const initialError = params.error ? ERROR_MESSAGES[params.error] : undefined;

  return (
    <LoginForm
      supabaseConfigured={supabaseConfigured}
      initialError={initialError}
    />
  );
}
