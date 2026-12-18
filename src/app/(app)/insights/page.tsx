import { ModulePlaceholder } from "@/components/layout/module-placeholder";
import { InsightsWorkspace } from "@/features/analytics/components/insights-workspace";
import { getInsightsSnapshot } from "@/features/analytics/service";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";

export default async function InsightsPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string }>;
}) {
  if (!isSupabaseConfigured()) {
    return (
      <ModulePlaceholder
        title="Insights"
        description="Understand planned vs. completed activity, goal trends, and data coverage."
        phaseLabel="Phase 5"
        emptyTitle="Supabase is not configured"
        emptyDescription="Configure .env.local and apply Phase 5 migrations to compute real analytics."
        plannedCapabilities={[
          "Planned vs. completed activity comparisons",
          "Goal milestone and habit consistency trends",
          "Transparent denominators and explicit no-data disclosures",
        ]}
      />
    );
  }

  const params = await searchParams;
  const rangeDays = params.range === "30" ? 30 : 7;
  const { user } = await requireAuthenticatedUser();
  const snapshot = await getInsightsSnapshot(user.id, rangeDays);

  return <InsightsWorkspace snapshot={snapshot} />;
}
