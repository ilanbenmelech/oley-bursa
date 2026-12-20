import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import { fetchPublicEvents } from "@/lib/publicData";
import { handleApiError } from "@/lib/apiResponse";
import type { PublicBootstrapResponse } from "@/lib/types";

export const dynamic = "force-dynamic";

/**
 * GET /api/public/bootstrap
 * טוען בקריאה אחת: רשימת משתתפים בסיסית (לצורך autocomplete) + כל האירועים
 * הפעילים עם מוני סטטוס ופירוט שמי. ראו אפיון סעיף 8.1.
 */
export async function GET() {
  try {
    const supabase = createServiceRoleClient();

    const [{ data: participants, error: participantsError }, events] =
      await Promise.all([
        supabase
          .from("participants")
          .select("id, display_name")
          .order("display_name", { ascending: true }),
        fetchPublicEvents(supabase),
      ]);

    if (participantsError) throw participantsError;

    const payload: PublicBootstrapResponse = {
      participants: (participants ?? []).map((p) => ({
        id: p.id,
        displayName: p.display_name,
      })),
      events,
    };

    return NextResponse.json(payload);
  } catch (err) {
    return handleApiError(err);
  }
}
