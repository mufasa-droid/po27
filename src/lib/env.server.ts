import "server-only";
import { z } from "zod";

const serverEnvSchema = z.object({
  supabaseSecretKey: z.string().min(1),
  allowedUserEmails: z.string().optional().default(""),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/**
 * Validates and returns server-only secrets. Never import this module from Client Components.
 */
export function getServerEnv(): ServerEnv {
  const parsed = serverEnvSchema.safeParse({
    supabaseSecretKey:
      process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY,
    allowedUserEmails: process.env.ALLOWED_USER_EMAILS,
  });

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid server environment configuration: ${issues}`);
  }

  return parsed.data;
}

/**
 * Parses the optional private-access email allowlist from server environment.
 */
export function getAllowedEmails(): string[] {
  const raw = process.env.ALLOWED_USER_EMAILS ?? "";
  return raw
    .split(",")
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

/**
 * Returns server-side AI provider configuration.
 * Defaults to the local deterministic mock provider until an external provider is approved.
 */
export function getAiConfig(): {
  provider: "mock" | "openai_compatible";
  apiKey: string | undefined;
  baseUrl: string;
  model: string;
} {
  const rawProvider = (process.env.AI_PROVIDER ?? "mock").trim().toLowerCase();
  const apiKey = process.env.AI_API_KEY?.trim() || undefined;
  const provider =
    rawProvider === "openai_compatible" && apiKey ? "openai_compatible" : "mock";

  const rawBaseUrl = (
    process.env.AI_BASE_URL?.trim() || "https://api.openai.com/v1"
  ).replace(/\/+$/, "");

  return {
    provider,
    apiKey,
    baseUrl: rawBaseUrl,
    model:
      process.env.AI_MODEL?.trim() ||
      (provider === "mock" ? "local-mock-coach-v1" : "gpt-4o-mini"),
  };
}
