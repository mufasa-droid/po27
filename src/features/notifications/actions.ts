"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/auth/session";
import { markNotificationRead } from "./service";

export async function markNotificationReadAction(
  notificationId: string,
): Promise<void> {
  const { user } = await requireAuthenticatedUser();
  await markNotificationRead(user.id, notificationId);
  revalidatePath("/", "layout");
}
