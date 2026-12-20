import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/adminAuth";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import { handleApiError } from "@/lib/apiResponse";
import { sortHebrewNames } from "@/lib/publicData";
import type { ResponseStatus } from "@/lib/types";

const paramsSchema = z.object({ id: z.string().uuid() });

interface Row {
  id: string;
  status: ResponseStatus;
  participant_id: string;
  men_count: number | null;
  women_count: number | null;
  children_count: number | null;
  participants: { display_name: string } | { display_name: string }[] | null;
}

function nameOf(p: Row["participants"]): string {
  if (!p) return "";
  return Array.isArray(p) ? p[0]?.display_name ?? "" : p.display_name;
}

/**
 * GET /api/admin/events/{eventId}/responses
 * מחזיר את כל התגובות לאירוע, מחולקות לשלוש עמודות לפי סטטוס (אפיון סעיף 5.4).
 * עבור "אגיע" כוללת גם את פירוט הגברים/נשים/ילדים שהוזן.
 */
export async function GET(_request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    await requireAdminUser();
    const { id } = paramsSchema.parse(params);
    const supabase = createServiceRoleClient();

    const { data, error } = await supabase
      .from("responses")
      .select("id, status, participant_id, men_count, women_count, children_count, participants ( display_name )")
      .eq("event_id", id);

    if (error) throw error;

    const rows = (data ?? []) as unknown as Row[];
    const toItem = (r: Row) => ({
      responseId: r.id,
      participantId: r.participant_id,
      displayName: nameOf(r.participants),
      men: r.men_count ?? 0,
      women: r.women_count ?? 0,
      children: r.children_count ?? 0,
    });

    const attending = rows.filter((r) => r.status === "attending").map(toItem);
    const notAttending = rows.filter((r) => r.status === "not_attending").map(toItem);
    const undecided = rows.filter((r) => r.status === "undecided").map(toItem);

    const byName = (a: { displayName: string }, b: { displayName: string }) =>
      sortHebrewNames([a.displayName, b.displayName])[0] === a.displayName ? -1 : 1;

    return NextResponse.json({
      attending: attending.sort(byName),
      notAttending: notAttending.sort(byName),
      undecided: undecided.sort(byName),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
