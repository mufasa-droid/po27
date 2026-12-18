import { LiveOverviewDashboard } from "@/features/overview/live-overview-dashboard";
import { OverviewDashboard } from "@/features/overview/overview-dashboard";
import { getLiveOverviewData } from "@/features/overview/service";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";

export default async function OverviewPage() {
  if (!isSupabaseConfigured()) {
    return <OverviewDashboard />;
  }

  const { user } = await requireAuthenticatedUser();
  const data = await getLiveOverviewData(user.id);

  return <LiveOverviewDashboard data={data} />;
}
