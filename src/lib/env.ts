import { z } from "zod";

const publicEnvSchema = z.object({
  appUrl: z.string().url().default("http://localhost:3000"),
  supabaseUrl: z.string().url(),
  supabasePublishableKey: z.string().min(1),
});

export type PublicEnv = z.infer<typeof publicEnvSchema>;

function readRawPublicEnv() {
  return {
    appUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
    supabasePublishableKey:
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  };
}

/**
 * Returns true when public Supabase client configuration is present and valid.
 */
export function isSupabaseConfigured(): boolean {
  return publicEnvSchema.safeParse(readRawPublicEnv()).success;
}

/**
 * Validates and returns public environment variables required for Supabase client usage.
 */
export function getPublicEnv(): PublicEnv {
  const parsed = publicEnvSchema.safeParse(readRawPublicEnv());

  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid public environment configuration: ${issues}`);
  }

  return parsed.data;
}
