import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PublicEvent, ResponseStatus } from "@/lib/types";
import { buildSummaryAndNames, sortHebrewNames, type ResponseLike } from "@/lib/summaryBuilder";

export { sortHebrewNames };

interface RawResponseRow {
  event_id: string;
  status: ResponseStatus;
  men_count: number | null;
  women_count: number | null;
  children_count: number | null;
  participants: { display_name: string } | { display_name: string }[] | null;
}

function getDisplayName(
  participants: RawResponseRow["participants"]
): string | null {
  if (!participants) return null;
  if (Array.isArray(participants)) return participants[0]?.display_name ?? null;
  return participants.display_name ?? null;
}

function toResponseLike(row: Omit<RawResponseRow, "event_id"> | RawResponseRow): ResponseLike {
  return {
    status: row.status,
    displayName: getDisplayName(row.participants),
    men: row.men_count ?? 0,
    women: row.women_count ?? 0,
    children: row.children_count ?? 0,
  };
}

/**
 * טוען את כל האירועים הפעילים (לא מחוקים) עם מוני סטטוס ורשימת שמות לכל סטטוס.
 * מתאים לגודל קבוצה קטן/בינוני (בית כנסת) - ראו אפיון סעיף 8.1.
 */
export async function fetchPublicEvents(
  supabase: SupabaseClient
): Promise<PublicEvent[]> {
  const { data: events, error: eventsError } = await supabase
    .from("events")
    .select(
      "id, title, event_date, start_time, location, description, is_open, display_order"
    )
    .is("deleted_at", null)
    // מיון כרונולוגי: לפי תאריך ואז שעה (אירועים ללא תאריך מוצגים אחרונים).
    .order("event_date", { ascending: true, nullsFirst: false })
    .order("start_time", { ascending: true, nullsFirst: false });

  if (eventsError) throw eventsError;
  if (!events || events.length === 0) return [];

  const eventIds = events.map((e) => e.id);

  const { data: responses, error: responsesError } = await supabase
    .from("responses")
    .select("event_id, status, men_count, women_count, children_count, participants ( display_name )")
    .in("event_id", eventIds);

  if (responsesError) throw responsesError;

  const rowsByEvent = new Map<string, ResponseLike[]>();
  for (const id of eventIds) rowsByEvent.set(id, []);

  for (const row of (responses ?? []) as unknown as RawResponseRow[]) {
    const list = rowsByEvent.get(row.event_id);
    if (!list) continue;
    list.push(toResponseLike(row));
  }

  return events.map((e) => {
    const { summary, namesByStatus } = buildSummaryAndNames(rowsByEvent.get(e.id) ?? []);
    return {
      id: e.id,
      title: e.title,
      eventDate: e.event_date,
      startTime: e.start_time,
      location: e.location,
      description: e.description,
      isOpen: e.is_open,
      displayOrder: e.display_order,
      summary,
      namesByStatus,
    } satisfies PublicEvent;
  });
}

/**
 * מחשב מחדש summary + namesByStatus עבור אירוע בודד (לאחר upsert תגובה),
 * כדי להחזיר ללקוח מצב מעודכן מיידית בלי לטעון מחדש את כל הדף.
 */
export async function fetchSingleEventSummary(
  supabase: SupabaseClient,
  eventId: string
) {
  const { data: responses, error } = await supabase
    .from("responses")
    .select("status, men_count, women_count, children_count, participants ( display_name )")
    .eq("event_id", eventId);

  if (error) throw error;

  const rows: ResponseLike[] = ((responses ?? []) as unknown as Omit<
    RawResponseRow,
    "event_id"
  >[]).map(toResponseLike);

  return buildSummaryAndNames(rows);
}
