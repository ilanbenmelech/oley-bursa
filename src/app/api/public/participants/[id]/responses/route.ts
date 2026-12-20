import { NextResponse } from "next/server";
import { z } from "zod";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import { handleApiError, jsonError } from "@/lib/apiResponse";
import type { ParticipantResponseItem } from "@/lib/types";

const paramsSchema = z.object({ id: z.string().uuid() });

/**
 * GET /api/public/participants/{participantId}/responses
 * טוען את כל התגובות הקיימות של משתתף נתון, כולל פירוט גברים/נשים/ילדים,
 * לטעינה בכרטיסי האירועים מיד לאחר בחירת שם קיים (אפיון סעיף 4.3, 6).
 */
export async function GET(_request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const { id } = paramsSchema.parse(params);
    const supabase = createServiceRoleClient();

    const { data, error } = await supabase
      .from("responses")
      .select("event_id, status, men_count, women_count, children_count")
      .eq("participant_id", id);

    if (error) throw error;

    const items: ParticipantResponseItem[] = (data ?? []).map((r) => ({
      eventId: r.event_id,
      status: r.status,
      men: r.men_count ?? 0,
      women: r.women_count ?? 0,
      children: r.children_count ?? 0,
    }));

    return NextResponse.json({ responses: items });
  } catch (err) {
    if (err instanceof z.ZodError) return jsonError("מזהה משתתף לא תקין", 400);
    return handleApiError(err);
  }
}
