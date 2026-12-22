import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import {
  revokeAllPushSubscriptions,
  savePushSubscription,
} from "@/features/notifications/channels-service";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { isSupabaseConfigured } from "@/lib/env";
import { logEvent } from "@/lib/logging/logger";
import { isAllowedPushEndpoint } from "@/lib/notifications/endpoint-validation";

const subscriptionSchema = z.object({
  endpoint: z
    .string()
    .url()
    .refine(isAllowedPushEndpoint, "Push endpoint must be a public HTTPS URL."),
  keys: z.object({
    p256dh: z.string().min(1),
    auth: z.string().min(1),
  }),
});

export async function POST(request: NextRequest) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 },
    );
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = subscriptionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid push subscription payload." },
      { status: 400 },
    );
  }

  try {
    await savePushSubscription(user.id, {
      endpoint: parsed.data.endpoint,
      p256dhKey: parsed.data.keys.p256dh,
      authKey: parsed.data.keys.auth,
      userAgent: request.headers.get("user-agent"),
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    logEvent("error", "push_subscription.save_failed", {
      metadata: {
        userId: user.id,
        reason: err instanceof Error ? err.message : "unknown",
      },
    });
    return NextResponse.json(
      { error: "Unable to save push subscription." },
      { status: 500 },
    );
  }
}

export async function DELETE() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase is not configured." },
      { status: 503 },
    );
  }

  const user = await getAuthenticatedUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await revokeAllPushSubscriptions(user.id);
    return NextResponse.json({ ok: true });
  } catch (err) {
    logEvent("error", "push_subscription.revoke_failed", {
      metadata: {
        userId: user.id,
        reason: err instanceof Error ? err.message : "unknown",
      },
    });
    return NextResponse.json(
      { error: "Unable to revoke push subscriptions." },
      { status: 500 },
    );
  }
}
