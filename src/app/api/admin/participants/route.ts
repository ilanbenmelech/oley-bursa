import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/adminAuth";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import { handleApiError } from "@/lib/apiResponse";
import type { AdminParticipantListItem } from "@/lib/types";

/**
 * GET /api/admin/participants?query=... - רשימת משתתפים + מספר תגובות שסימנו.
 * תומך בחיפוש חופשי לפי שם (ilike).
 */
export async function GET(request: Request) {
  try {
    await requireAdminUser();
    const supabase = createServiceRoleClient();
    const { searchParams } = new URL(request.url);
    const query = searchParams.get("query")?.trim();

    let participantsQuery = supabase
      .from("participants")
      .select("id, display_name, created_at")
      .order("display_name", { ascending: true });

    if (query) {
      participantsQuery = participantsQuery.ilike("display_name", `%${query}%`);
    }

    const { data: participants, error } = await participantsQuery;
    if (error) throw error;

    const ids = (participants ?? []).map((p) => p.id);
    const countByParticipant = new Map<string, number>();

    if (ids.length > 0) {
      const { data: responseRows, error: countError } = await supabase
        .from("responses")
        .select("participant_id")
        .in("participant_id", ids);
      if (countError) throw countError;
      for (const row of responseRows ?? []) {
        countByParticipant.set(
          row.participant_id,
          (countByParticipant.get(row.participant_id) ?? 0) + 1
        );
      }
    }

    const items: AdminParticipantListItem[] = (participants ?? []).map((p) => ({
      id: p.id,
      displayName: p.display_name,
      createdAt: p.created_at,
      responseCount: countByParticipant.get(p.id) ?? 0,
    }));

    return NextResponse.json({ participants: items });
  } catch (err) {
    return handleApiError(err);
  }
}
