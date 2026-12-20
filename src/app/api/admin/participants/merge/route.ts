import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/adminAuth";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import { mergeParticipantsSchema } from "@/lib/validation";
import { handleApiError, jsonError } from "@/lib/apiResponse";
import { logAdminAction } from "@/lib/adminAudit";
import type { ResponseStatus } from "@/lib/types";

interface ResponseRow {
  id: string;
  event_id: string;
  status: ResponseStatus;
}

/**
 * POST /api/admin/participants/merge
 * ממזג משתתף מקור לתוך משתתף יעד: כל תגובות המקור עוברות ליעד; באירוע שבו לשניהם
 * יש תגובה (התנגשות), נבחרת התגובה לפי conflictResolution (ברירת מחדל: target).
 * dryRun=true מחזיר רק את רשימת ההתנגשויות בלי לבצע שינוי - ראו אפיון סעיף 5.3, תרחיש 5.
 */
export async function POST(request: Request) {
  try {
    const admin = await requireAdminUser();
    const body = await request.json();
    const { sourceParticipantId, targetParticipantId, dryRun, conflictResolution } =
      mergeParticipantsSchema.parse(body);

    if (sourceParticipantId === targetParticipantId) {
      return jsonError("יש לבחור שני משתתפים שונים למיזוג.", 400);
    }

    const supabase = createServiceRoleClient();

    const [{ data: source, error: sourceError }, { data: target, error: targetError }] =
      await Promise.all([
        supabase
          .from("participants")
          .select("id, display_name")
          .eq("id", sourceParticipantId)
          .maybeSingle(),
        supabase
          .from("participants")
          .select("id, display_name")
          .eq("id", targetParticipantId)
          .maybeSingle(),
      ]);
    if (sourceError) throw sourceError;
    if (targetError) throw targetError;
    if (!source) return jsonError("משתתף המקור לא נמצא.", 404);
    if (!target) return jsonError("משתתף היעד לא נמצא.", 404);

    const [{ data: sourceResponses, error: srErr }, { data: targetResponses, error: trErr }] =
      await Promise.all([
        supabase
          .from("responses")
          .select("id, event_id, status")
          .eq("participant_id", sourceParticipantId),
        supabase
          .from("responses")
          .select("id, event_id, status")
          .eq("participant_id", targetParticipantId),
      ]);
    if (srErr) throw srErr;
    if (trErr) throw trErr;

    const targetByEvent = new Map<string, ResponseRow>(
      ((targetResponses ?? []) as ResponseRow[]).map((r) => [r.event_id, r])
    );

    const eventIds = [
      ...new Set([...targetByEvent.keys(), ...((sourceResponses ?? []) as ResponseRow[]).map((r) => r.event_id)]),
    ];
    const { data: eventsMeta } = await supabase
      .from("events")
      .select("id, title")
      .in("id", eventIds.length > 0 ? eventIds : ["00000000-0000-0000-0000-000000000000"]);
    const titleByEvent = new Map((eventsMeta ?? []).map((e) => [e.id, e.title]));

    const conflicts: {
      eventId: string;
      eventTitle: string;
      sourceStatus: ResponseStatus;
      targetStatus: ResponseStatus;
    }[] = [];

    for (const sr of (sourceResponses ?? []) as ResponseRow[]) {
      const tr = targetByEvent.get(sr.event_id);
      if (tr && tr.status !== sr.status) {
        conflicts.push({
          eventId: sr.event_id,
          eventTitle: titleByEvent.get(sr.event_id) ?? "",
          sourceStatus: sr.status,
          targetStatus: tr.status,
        });
      }
    }

    if (dryRun) {
      return NextResponse.json({ conflicts });
    }

    // 1. אירועים בהם רק למקור יש תגובה (אין ליעד) - מעבירים את הבעלות לתגובת היעד.
    const eventsToMove = ((sourceResponses ?? []) as ResponseRow[]).filter(
      (sr) => !targetByEvent.has(sr.event_id)
    );
    if (eventsToMove.length > 0) {
      await Promise.all(
        eventsToMove.map((sr) =>
          supabase
            .from("responses")
            .update({ participant_id: targetParticipantId })
            .eq("id", sr.id)
        )
      );
    }

    // 2. אירועים בהם יש התנגשות - לפי conflictResolution (ברירת מחדל: נשארת תגובת ה-target).
    for (const conflict of conflicts) {
      const resolution = conflictResolution?.[conflict.eventId] ?? "target";
      if (resolution === "source") {
        const targetRow = targetByEvent.get(conflict.eventId);
        if (targetRow) {
          await supabase
            .from("responses")
            .update({ status: conflict.sourceStatus })
            .eq("id", targetRow.id);
        }
      }
      // אם resolution === "target": אין צורך בפעולה, תגובת ה-target כבר נכונה.
    }

    // 3. מחיקת משתתף המקור - מוחקת (cascade) את כל תגובותיו שנותרו (ההתנגשויות שלא הועברו).
    const { error: deleteError } = await supabase
      .from("participants")
      .delete()
      .eq("id", sourceParticipantId);
    if (deleteError) throw deleteError;

    await logAdminAction(supabase, admin.email, "participant.merge", {
      sourceParticipantId,
      sourceDisplayName: source.display_name,
      targetParticipantId,
      targetDisplayName: target.display_name,
      conflictsResolved: conflicts.length,
    });

    return NextResponse.json({ ok: true, movedResponses: eventsToMove.length, conflicts });
  } catch (err) {
    return handleApiError(err);
  }
}
