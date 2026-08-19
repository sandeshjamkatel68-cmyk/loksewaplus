import { createClient } from "@/lib/supabase/client";
import type { Json } from "@/lib/supabase/database.types";

/**
 * Every admin write in this app follows the same shape: mutate, then
 * write one row here. Centralized so every screen logs consistently.
 */
export async function writeAuditLog(entry: {
  actorId: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  before?: Json | null;
  after?: Json | null;
  comment?: string | null;
}) {
  const supabase = createClient();
  await supabase.from("audit_logs").insert({
    actor_id: entry.actorId,
    action: entry.action,
    entity_type: entry.entityType,
    entity_id: entry.entityId ?? null,
    before: entry.before ?? null,
    after: entry.after ?? null,
    comment: entry.comment ?? null,
  });
}
