import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const DAILY_AI_REQUEST_LIMIT = 20;

export async function checkAiDailyQuota(userId: string): Promise<{
  allowed: boolean;
  usedLast24h: number;
  limit: number;
}> {
  const supabase = await createSupabaseServerClient();
  const sinceIso = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const { count, error } = await supabase
    .from("ai_usage_logs")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", sinceIso);

  if (error) {
    throw new Error(`Failed to check AI quota: ${error.message}`);
  }

  const usedLast24h = count ?? 0;
  return {
    allowed: usedLast24h < DAILY_AI_REQUEST_LIMIT,
    usedLast24h,
    limit: DAILY_AI_REQUEST_LIMIT,
  };
}
