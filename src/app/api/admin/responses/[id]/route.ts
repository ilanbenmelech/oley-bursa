import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/adminAuth";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import { updateResponseSchema } from "@/lib/validation";
import { handleApiError, jsonError } from "@/lib/apiResponse";
import { logAdminAction } from "@/lib/adminAudit";

const paramsSchema = z.object({ id: z.string().uuid() });

/**
 * PATCH /api/admin/responses/{id} - שינוי ידני של סטטוס תגובה ע"י מנהל,
 * כולל פירוט גברים/נשים/ילדים (רלוונטי רק כש-status === "attending";
 * עבור סטטוסים אחרים המספרים מאופסים).
 */
export async function PATCH(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await requireAdminUser();
    const { id } = paramsSchema.parse(params);
    const body = await request.json();
    const { status, men, women, children } = updateResponseSchema.parse(body);
    const supabase = createServiceRoleClient();

    const isAttending = status === "attending";
    const update = {
      status,
      men_count: isAttending ? men ?? 1 : 0,
      women_count: isAttending ? women ?? 0 : 0,
      children_count: isAttending ? children ?? 0 : 0,
    };

    const { data: updated, error } = await supabase
      .from("responses")
      .update(update)
      .eq("id", id)
      .select("id")
      .maybeSingle();

    if (error) throw error;
    if (!updated) return jsonError("התגובה לא נמצאה.", 404);

    await logAdminAction(supabase, admin.email, "response.update", {
      responseId: id,
      newStatus: status,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}

/**
 * DELETE /api/admin/responses/{id} - מחיקת תגובה בודדת (חוזרת למצב "ללא תשובה").
 */
export async function DELETE(_request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await requireAdminUser();
    const { id } = paramsSchema.parse(params);
    const supabase = createServiceRoleClient();

    const { error } = await supabase.from("responses").delete().eq("id", id);
    if (error) throw error;

    await logAdminAction(supabase, admin.email, "response.delete", { responseId: id });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
