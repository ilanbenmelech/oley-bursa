import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * תיעוד בסיסי של פעולות מנהל רגישות, ראו אפיון סעיף 9.
 * כשל בתיעוד אינו אמור לחסום את הפעולה עצמה - לכן שגיאות כאן רק נרשמות ל-console.
 */
export async function logAdminAction(
  supabase: SupabaseClient,
  actorEmail: string | null | undefined,
  action: string,
  details?: Record<string, unknown>
) {
  try {
    await supabase.from("admin_audit_log").insert({
      actor_email: actorEmail ?? null,
      action,
      details: details ?? null,
    });
  } catch (err) {
    console.error("admin_audit_log insert failed", err);
  }
}
