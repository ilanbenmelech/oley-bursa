import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import { resolveParticipantSchema } from "@/lib/validation";
import { normalizeName, cleanDisplayName, isValidDisplayName } from "@/lib/normalizeName";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { jsonError, handleApiError } from "@/lib/apiResponse";

/**
 * POST /api/public/participants/resolve
 * מוצא משתתף קיים לפי שם מנורמל, או יוצר משתתף חדש אם לא נמצא.
 * ראו אפיון סעיף 8.1 + סעיף 6 (כללי התנהגות עסקיים).
 */
export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`resolve:${ip}`, 15, 60_000);
    if (!rate.allowed) {
      return jsonError(
        "יותר מדי בקשות. נסו שוב בעוד רגע.",
        429
      );
    }

    const body = await request.json();
    const { displayName: rawDisplayName } = resolveParticipantSchema.parse(body);

    const cleaned = cleanDisplayName(rawDisplayName);
    if (!isValidDisplayName(cleaned)) {
      return jsonError("שם חייב להכיל בין 2 ל-80 תווים.", 400);
    }
    if (cleaned.length > 80) {
      return jsonError("שם ארוך מדי (עד 80 תווים).", 400);
    }

    const normalized = normalizeName(cleaned);
    const supabase = createServiceRoleClient();

    const { data: existing, error: findError } = await supabase
      .from("participants")
      .select("id, display_name")
      .eq("normalized_name", normalized)
      .maybeSingle();

    if (findError) throw findError;

    if (existing) {
      return NextResponse.json({
        id: existing.id,
        displayName: existing.display_name,
        created: false,
      });
    }

    const { data: created, error: insertError } = await supabase
      .from("participants")
      .insert({ display_name: cleaned, normalized_name: normalized })
      .select("id, display_name")
      .single();

    if (insertError) {
      // מרוץ אפשרי: שני משתתפים נוצרים באותו רגע עם אותו שם מנורמל (unique violation).
      if (insertError.code === "23505") {
        const { data: raceExisting, error: raceError } = await supabase
          .from("participants")
          .select("id, display_name")
          .eq("normalized_name", normalized)
          .maybeSingle();
        if (raceError) throw raceError;
        if (raceExisting) {
          return NextResponse.json({
            id: raceExisting.id,
            displayName: raceExisting.display_name,
            created: false,
          });
        }
      }
      throw insertError;
    }

    return NextResponse.json({
      id: created.id,
      displayName: created.display_name,
      created: true,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
