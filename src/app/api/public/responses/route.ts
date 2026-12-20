import { NextResponse } from "next/server";
import { createServiceRoleClient } from "@/lib/supabase/serviceRole";
import { upsertResponseSchema } from "@/lib/validation";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { jsonError, handleApiError } from "@/lib/apiResponse";
import { fetchPublicEvents, fetchSingleEventSummary } from "@/lib/publicData";
import { setParticipantDefault } from "@/lib/defaultResponse";
import type { ParticipantResponseItem } from "@/lib/types";

/**
 * PUT /api/public/responses
 * יוצר/מעדכן (upsert) תגובה יחידה של משתתף לאירוע, כולל פירוט מספר הגברים/
 * נשים/ילדים (רלוונטי רק כאשר status === "attending"; עבור סטטוסים אחרים
 * המספרים מאופסים, כיוון שאיש לא מגיע). חוסם עדכון אם האירוע סגור להרשמה
 * או מחוק. ראו אפיון סעיפים 6, 8.1, 8.3.
 *
 * כאשר setAsDefault === true: הבחירה הזו הופכת גם לברירת המחדל של המשתתף,
 * ומוחלת מיידית על כל אירוע פתוח אחר שטרם נערך וללא תגובה מפורשת קודמת
 * (ראו src/lib/defaultResponse.ts) - במקרה כזה מוחזרת גם רשימת כל האירועים
 * המעודכנת וכל תגובות המשתתף, כדי שהלקוח ירענן את כולם בבת אחת.
 */
export async function PUT(request: Request) {
  try {
    const ip = getClientIp(request);
    const rate = checkRateLimit(`response:${ip}`, 40, 60_000);
    if (!rate.allowed) {
      return jsonError("יותר מדי בקשות. נסו שוב בעוד רגע.", 429);
    }

    const body = await request.json();
    const { participantId, eventId, status, men, women, children, setAsDefault } =
      upsertResponseSchema.parse(body);

    const supabase = createServiceRoleClient();

    const { data: event, error: eventError } = await supabase
      .from("events")
      .select("id, is_open, deleted_at")
      .eq("id", eventId)
      .maybeSingle();

    if (eventError) throw eventError;
    if (!event || event.deleted_at) {
      return jsonError("האירוע אינו קיים.", 404);
    }
    if (!event.is_open) {
      return jsonError("ההרשמה לאירוע זה נסגרה.", 409);
    }

    const { data: participant, error: participantError } = await supabase
      .from("participants")
      .select("id")
      .eq("id", participantId)
      .maybeSingle();

    if (participantError) throw participantError;
    if (!participant) {
      return jsonError("משתתף לא נמצא. בחרו שם מחדש.", 404);
    }

    const isAttending = status === "attending";
    const menCount = isAttending ? men ?? 1 : 0;
    const womenCount = isAttending ? women ?? 0 : 0;
    const childrenCount = isAttending ? children ?? 0 : 0;

    const { data: upserted, error: upsertError } = await supabase
      .from("responses")
      .upsert(
        {
          participant_id: participantId,
          event_id: eventId,
          status,
          men_count: menCount,
          women_count: womenCount,
          children_count: childrenCount,
          is_default: Boolean(setAsDefault),
        },
        { onConflict: "participant_id,event_id" }
      )
      .select("id, status, event_id, participant_id, men_count, women_count, children_count")
      .single();

    if (upsertError) throw upsertError;

    let refreshedEvents: Awaited<ReturnType<typeof fetchPublicEvents>> | undefined;
    let refreshedParticipantResponses: ParticipantResponseItem[] | undefined;

    if (setAsDefault) {
      await setParticipantDefault(
        supabase,
        participantId,
        { status, men: menCount, women: womenCount, children: childrenCount },
        eventId
      );

      refreshedEvents = await fetchPublicEvents(supabase);

      const { data: responseRows, error: responseRowsError } = await supabase
        .from("responses")
        .select("event_id, status, men_count, women_count, children_count")
        .eq("participant_id", participantId);
      if (responseRowsError) throw responseRowsError;

      refreshedParticipantResponses = (responseRows ?? []).map((r) => ({
        eventId: r.event_id,
        status: r.status,
        men: r.men_count ?? 0,
        women: r.women_count ?? 0,
        children: r.children_count ?? 0,
      }));
    }

    const { summary, namesByStatus } = await fetchSingleEventSummary(
      supabase,
      eventId
    );

    return NextResponse.json({
      response: {
        id: upserted.id,
        status: upserted.status,
        eventId: upserted.event_id,
        participantId: upserted.participant_id,
        men: upserted.men_count,
        women: upserted.women_count,
        children: upserted.children_count,
      },
      summary,
      namesByStatus,
      ...(refreshedEvents ? { events: refreshedEvents } : {}),
      ...(refreshedParticipantResponses
        ? { participantResponses: refreshedParticipantResponses }
        : {}),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
