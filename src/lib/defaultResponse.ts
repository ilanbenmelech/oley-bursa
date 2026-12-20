import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { ResponseStatus } from "@/lib/types";
import { todayDateString } from "@/lib/eventEligibility";

export { todayDateString };

export interface DefaultResponseValues {
  status: ResponseStatus;
  men: number;
  women: number;
  children: number;
}

/**
 * מזהי האירועים ה"זכאים" לקבלת ברירת מחדל: פתוחים להרשמה, לא מחוקים, וטרם
 * נערכו (event_date הוא null, או תאריך היום ואילך). ראו בקשת המשתמש (דצמבר 2026):
 * ברירת מחדל חלה רק על אירועים פתוחים שעוד לא קרו, גם אם יתווספו בעתיד.
 */
async function fetchEligibleEventIds(
  supabase: SupabaseClient,
  onlyEventId?: string
): Promise<string[]> {
  const today = todayDateString();
  let query = supabase
    .from("events")
    .select("id")
    .is("deleted_at", null)
    .eq("is_open", true)
    .or(`event_date.is.null,event_date.gte.${today}`);

  if (onlyEventId) query = query.eq("id", onlyEventId);

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).map((row) => row.id as string);
}

/**
 * מעדכן את ברירת המחדל של משתתף (participants.default_*) ומחיל אותה מיידית
 * על כל אירוע זכאי (פתוח, טרם נערך) שעליו אין למשתתף תגובה מפורשת
 * (responses.is_default = false). currentEventId מוחרג כאן כי הקורא כבר
 * כתב אותו ישירות באותה קריאה (upsert רגיל) - אין בכך צורך מעשי (אידמפוטנטי),
 * זה רק חוסך כתיבה כפולה. אירועים עם תגובה מפורשת (is_default = false)
 * נשארים כפי שהם, לפי בקשת המשתמש: "האדם יוכל לשנות אירוע בודד".
 */
export async function setParticipantDefault(
  supabase: SupabaseClient,
  participantId: string,
  values: DefaultResponseValues,
  currentEventId: string
): Promise<void> {
  const { error: participantError } = await supabase
    .from("participants")
    .update({
      default_status: values.status,
      default_men_count: values.men,
      default_women_count: values.women,
      default_children_count: values.children,
    })
    .eq("id", participantId);
  if (participantError) throw participantError;

  const eligibleEventIds = await fetchEligibleEventIds(supabase);
  const targetEventIds = eligibleEventIds.filter((id) => id !== currentEventId);
  if (targetEventIds.length === 0) return;

  const { data: existingResponses, error: existingError } = await supabase
    .from("responses")
    .select("event_id, is_default")
    .eq("participant_id", participantId)
    .in("event_id", targetEventIds);
  if (existingError) throw existingError;

  const explicitlyOverriddenEventIds = new Set(
    (existingResponses ?? [])
      .filter((row) => !row.is_default)
      .map((row) => row.event_id as string)
  );

  const rowsToUpsert = targetEventIds
    .filter((eventId) => !explicitlyOverriddenEventIds.has(eventId))
    .map((eventId) => ({
      participant_id: participantId,
      event_id: eventId,
      status: values.status,
      men_count: values.men,
      women_count: values.women,
      children_count: values.children,
      is_default: true,
    }));

  if (rowsToUpsert.length === 0) return;

  const { error: upsertError } = await supabase
    .from("responses")
    .upsert(rowsToUpsert, { onConflict: "participant_id,event_id" });
  if (upsertError) throw upsertError;
}

/**
 * מחיל ברירות מחדל קיימות על אירוע בודד - נקרא אחרי יצירת אירוע חדש, או אחרי
 * כל עדכון של אירוע קיים (כולל פתיחה מחדש להרשמה), כדי שהברירה תחול גם על
 * "אירועים שיתווספו בעתיד" כפי שהמשתמש ביקש. no-op אם האירוע לא זכאי
 * (סגור / כבר נערך / מחוק) - נבדק מחדש מול בסיס הנתונים בכל קריאה.
 */
export async function applyDefaultsToEvent(
  supabase: SupabaseClient,
  eventId: string
): Promise<void> {
  const [eligibleId] = await fetchEligibleEventIds(supabase, eventId);
  if (!eligibleId) return;

  const { data: participantsWithDefault, error: participantsError } = await supabase
    .from("participants")
    .select(
      "id, default_status, default_men_count, default_women_count, default_children_count"
    )
    .not("default_status", "is", null);
  if (participantsError) throw participantsError;
  if (!participantsWithDefault || participantsWithDefault.length === 0) return;

  const { data: existingResponses, error: existingError } = await supabase
    .from("responses")
    .select("participant_id")
    .eq("event_id", eventId);
  if (existingError) throw existingError;

  const participantsWithResponse = new Set(
    (existingResponses ?? []).map((row) => row.participant_id as string)
  );

  const rowsToInsert = participantsWithDefault
    .filter((p) => !participantsWithResponse.has(p.id as string))
    .map((p) => ({
      participant_id: p.id,
      event_id: eventId,
      status: p.default_status as ResponseStatus,
      men_count: p.default_men_count,
      women_count: p.default_women_count,
      children_count: p.default_children_count,
      is_default: true,
    }));

  if (rowsToInsert.length === 0) return;

  const { error: insertError } = await supabase.from("responses").insert(rowsToInsert);
  if (insertError) throw insertError;
}
