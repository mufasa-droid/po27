import { notFound } from "next/navigation";
import { GoalDetailView } from "@/features/goals/components/goal-detail-view";
import { getGoalDetailData } from "@/features/goals/service";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";

export default async function GoalDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  if (!isSupabaseConfigured()) {
    notFound();
  }

  const { id } = await params;
  const { user } = await requireAuthenticatedUser();
  const data = await getGoalDetailData(user.id, id);

  if (!data) {
    notFound();
  }

  return <GoalDetailView data={data} />;
}
