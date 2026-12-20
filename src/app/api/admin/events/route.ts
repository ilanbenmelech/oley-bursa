import { NextResponse } from "next/server";
import { requireAdminUser } from "@/lib/adminAuth";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import { eventFormSchema } from "@/lib/validation";
import { handleApiError } from "@/lib/apiResponse";
import { logAdminAction } from "@/lib/adminAudit";
import { applyDefaultsToEvent } from "@/lib/defaultResponse";
import type { AdminEventListItem } from "@/lib/types";

interface AttendingTotals {
  men: number;
  women: number;
  children: number;
}

/**
 * GET /api/admin/events - כל האירועים (כולל סגורים, לא כולל מחוקים) + סך
 * הגברים/נשים/ילדים שסימנו "אגיע" לכל אחד.
 */
export async function GET() {
  try {
    await requireAdminUser();
    const supabase = createServiceRoleClient();

    const { data: events, error } = await supabase
      .from("events")
      .select(
        "id, title, event_date, start_time, location, description, is_open, display_order, created_at, updated_at"
      )
      .is("deleted_at", null)
      // מיון כרונולוגי: לפי תאריך ואז שעה (אירועים ללא תאריך מוצגים אחרונים).
      .order("event_date", { ascending: true, nullsFirst: false })
      .order("start_time", { ascending: true, nullsFirst: false });

    if (error) throw error;

    const eventIds = (events ?? []).map((e) => e.id);
    const totalsByEvent = new Map<string, AttendingTotals>();

    if (eventIds.length > 0) {
      const { data: attendingRows, error: countsError } = await supabase
        .from("responses")
        .select("event_id, men_count, women_count, children_count")
        .in("event_id", eventIds)
        .eq("status", "attending");
      if (countsError) throw countsError;
      for (const row of attendingRows ?? []) {
        const current = totalsByEvent.get(row.event_id) ?? { men: 0, women: 0, children: 0 };
        current.men += row.men_count ?? 0;
        current.women += row.women_count ?? 0;
        current.children += row.children_count ?? 0;
        totalsByEvent.set(row.event_id, current);
      }
    }

    const items: AdminEventListItem[] = (events ?? []).map((e) => {
      const totals = totalsByEvent.get(e.id) ?? { men: 0, women: 0, children: 0 };
      return {
        id: e.id,
        title: e.title,
        eventDate: e.event_date,
        startTime: e.start_time,
        location: e.location,
        description: e.description,
        isOpen: e.is_open,
        displayOrder: e.display_order,
        attendingMen: totals.men,
        attendingWomen: totals.women,
        attendingChildren: totals.children,
        createdAt: e.created_at,
        updatedAt: e.updated_at,
      };
    });

    return NextResponse.json({ events: items });
  } catch (err) {
    return handleApiError(err);
  }
}

/**
 * POST /api/admin/events - יצירת אירוע חדש. display_order מקבל אוטומטית את הערך הבא בתור.
 */
export async function POST(request: Request) {
  try {
    const admin = await requireAdminUser();
    const body = await request.json();
    const input = eventFormSchema.parse(body);
    const supabase = createServiceRoleClient();

    const { data: maxOrderRow } = await supabase
      .from("events")
      .select("display_order")
      .is("deleted_at", null)
      .order("display_order", { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextOrder = (maxOrderRow?.display_order ?? 0) + 1;

    const { data: created, error } = await supabase
      .from("events")
      .insert({
        title: input.title,
        event_date: input.eventDate ?? null,
        start_time: input.startTime ?? null,
        location: input.location ?? null,
        description: input.description ?? null,
        is_open: input.isOpen ?? true,
        display_order: input.displayOrder ?? nextOrder,
      })
      .select("id, title")
      .single();

    if (error) throw error;

    // מחיל מיידית ברירות מחדל קיימות של משתתפים על האירוע החדש (אם פתוח
    // וטרם נערך) - כך ש"אירועים שיתווספו בעתיד" (לפי בקשת המשתמש) יכללו
    // אוטומטית את מי שכבר קבע ברירת מחדל.
    await applyDefaultsToEvent(supabase, created.id);

    await logAdminAction(supabase, admin.email, "event.create", {
      eventId: created.id,
      title: created.title,
    });

    return NextResponse.json({ id: created.id }, { status: 201 });
  } catch (err) {
    return handleApiError(err);
  }
}
