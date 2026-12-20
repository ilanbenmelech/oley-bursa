import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/adminAuth";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import { updateParticipantSchema } from "@/lib/validation";
import { normalizeName, cleanDisplayName } from "@/lib/normalizeName";
import { handleApiError, jsonError } from "@/lib/apiResponse";
import { logAdminAction } from "@/lib/adminAudit";

const paramsSchema = z.object({ id: z.string().uuid() });

/**
 * PATCH /api/admin/participants/{id} - תיקון איות/שם משתתף.
 */
export async function PATCH(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await requireAdminUser();
    const { id } = paramsSchema.parse(params);
    const body = await request.json();
    const { displayName } = updateParticipantSchema.parse(body);
    const supabase = createServiceRoleClient();

    const cleaned = cleanDisplayName(displayName);
    const normalized = normalizeName(cleaned);

    const { data: collision, error: collisionError } = await supabase
      .from("participants")
      .select("id")
      .eq("normalized_name", normalized)
      .neq("id", id)
      .maybeSingle();
    if (collisionError) throw collisionError;
    if (collision) {
      return jsonError(
        "כבר קיים משתתף אחר עם שם זהה (לאחר נרמול). ניתן להשתמש בכלי מיזוג משתתפים.",
        409
      );
    }

    const { error } = await supabase
      .from("participants")
      .update({ display_name: cleaned, normalized_name: normalized })
      .eq("id", id);

    if (error) throw error;

    await logAdminAction(supabase, admin.email, "participant.update", {
      participantId: id,
      newDisplayName: cleaned,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}

/**
 * DELETE /api/admin/participants/{id} - מחיקת משתתף וכל תגובותיו (ON DELETE CASCADE).
 */
export async function DELETE(_request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await requireAdminUser();
    const { id } = paramsSchema.parse(params);
    const supabase = createServiceRoleClient();

    const { data: existing, error: findError } = await supabase
      .from("participants")
      .select("id, display_name")
      .eq("id", id)
      .maybeSingle();
    if (findError) throw findError;
    if (!existing) return jsonError("המשתתף לא נמצא.", 404);

    const { error } = await supabase.from("participants").delete().eq("id", id);
    if (error) throw error;

    await logAdminAction(supabase, admin.email, "participant.delete", {
      participantId: id,
      displayName: existing.display_name,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
