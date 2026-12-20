import { NextResponse } from "next/server";
import { z } from "zod";
import { requireAdminUser } from "@/lib/adminAuth";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import { eventFormSchema } from "@/lib/validation";
import { handleApiError, jsonError } from "@/lib/apiResponse";
import { logAdminAction } from "@/lib/adminAudit";
import { applyDefaultsToEvent } from "@/lib/defaultResponse";

const paramsSchema = z.object({ id: z.string().uuid() });

/**
 * PATCH /api/admin/events/{id} - עריכת אירוע קיים (כולל פתיחה/סגירה להרשמה).
 * כל השדות אופציונליים - מתעדכנים רק אלו שנשלחו.
 */
export async function PATCH(request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await requireAdminUser();
    const { id } = paramsSchema.parse(params);
    const body = await request.json();
    const input = eventFormSchema.partial().parse(body);
    const supabase = createServiceRoleClient();

    const update: Record<string, unknown> = {};
    if (input.title !== undefined) update.title = input.title;
    if (input.eventDate !== undefined) update.event_date = input.eventDate;
    if (input.startTime !== undefined) update.start_time = input.startTime;
    if (input.location !== undefined) update.location = input.location;
    if (input.description !== undefined) update.description = input.description;
    if (input.isOpen !== undefined) update.is_open = input.isOpen;
    if (input.displayOrder !== undefined) update.display_order = input.displayOrder;

    if (Object.keys(update).length === 0) {
      return jsonError("לא נשלחו שדות לעדכון.", 400);
    }

    const { data: updated, error } = await supabase
      .from("events")
      .update(update)
      .eq("id", id)
      .select("id, title")
      .single();

    if (error) throw error;
    if (!updated) return jsonError("האירוע לא נמצא.", 404);

    // אחרי כל עדכון (כולל פתיחה מחדש להרשמה או שינוי תאריך) - מחיל מחדש
    // ברירות מחדל קיימות על האירוע, למקרה שהעדכון הפך אותו לזכאי. no-op
    // אם האירוע עדיין לא זכאי (סגור / כבר נערך).
    await applyDefaultsToEvent(supabase, id);

    await logAdminAction(supabase, admin.email, "event.update", {
      eventId: id,
      changes: update,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}

/**
 * DELETE /api/admin/events/{id} - מחיקה רכה (soft delete): האירוע מוסתר לצמיתות
 * מהדף הציבורי ומרשימת המנהל, יחד עם כל הבחירות שנרשמו עבורו.
 */
export async function DELETE(_request: Request, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const admin = await requireAdminUser();
    const { id } = paramsSchema.parse(params);
    const supabase = createServiceRoleClient();

    const { data: existing, error: findError } = await supabase
      .from("events")
      .select("id, title")
      .eq("id", id)
      .maybeSingle();
    if (findError) throw findError;
    if (!existing) return jsonError("האירוע לא נמצא.", 404);

    const { error } = await supabase
      .from("events")
      .update({ deleted_at: new Date().toISOString() })
      .eq("id", id);

    if (error) throw error;

    await logAdminAction(supabase, admin.email, "event.delete", {
      eventId: id,
      title: existing.title,
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleApiError(err);
  }
}
