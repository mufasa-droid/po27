import "server-only";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type AuditActorType = "user" | "system" | "ai_approved_action";

export interface AuditEventInput {
  userId: string;
  actorType?: AuditActorType;
  action: string;
  entityType: string;
  entityId: string;
  metadata?: Record<string, string | number | boolean | null>;
}

/**
 * Appends a redacted audit event using the server-only admin client.
 * Never store journal text, financial figures, or secret tokens in metadata.
 */
export async function recordAuditEvent(input: AuditEventInput): Promise<void> {
  const admin = createSupabaseAdminClient();
  const { error } = await admin.from("audit_events").insert({
    user_id: input.userId,
    actor_type: input.actorType ?? "user",
    action: input.action,
    entity_type: input.entityType,
    entity_id: input.entityId,
    metadata: input.metadata ?? {},
  });

  if (error) {
    throw new Error(`Failed to record audit event: ${error.message}`);
  }
}
